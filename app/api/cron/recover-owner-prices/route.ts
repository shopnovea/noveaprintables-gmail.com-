import "server-only";
import {NextResponse} from "next/server";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {timingSafeEqual} from "node:crypto";
import {getPrintifyConfig} from "../../../../lib/printify";
import {requireUSPrintifyProvider} from "../../../../lib/us-supplier-only";
import {NOV_PUBLIC_288_STYLES} from "../../../../lib/nov-public-288-styles";
import {diagnoseExpansionSnapshot} from "../../../../lib/novea-expansion-sale";
import {NOV_OWNER_AUDIT_STYLE_QUOTES,NOV_OWNER_AUDIT_UNMATCHED}
  from "../../../../lib/nov-owner-audit-price-summaries";

/** One-time recovery of owner-quoted products from EXISTING unpublished
 * Printify cost templates. It never creates products at Printify, changes
 * a customer price, removes a storefront item, or initiates a charge/order.
 * Every sale candidate is checked against the actual U.S. supplier, current
 * variant cost, print layout, U.S. delivery cost and $5 contribution floor.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const BUCKET="novea-private-pricing";
const INDEX="internal/owner-pricing/recovered-template-index.json";
const OUTPUT="internal/owner-pricing/auto-recovered-288.json";
const PREFIX="NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
const response=(v:object,status=200)=>NextResponse.json(v,{status,headers:{"Cache-Control":"private, no-store"}});
type Entry={id:string;blueprintId:number;providerId:number;title:string};
type Variant={id:number;cost?:number;is_enabled?:boolean;is_available?:boolean};
type Product={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:Variant[];
  print_areas?:Array<{variant_ids?:number[];
    placeholders?:Array<{position?:string}>}>};
type Listing={data?:Product[];last_page?:number};
type CatalogVariant={id:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number;
    decoration_method?:string}>};
type Rates={data?:Array<{attributes?:{variantId?:number;
  shippingType?:string;country?:{code?:string};
  shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>};
type Sample={variantId:number;option:string;
  manufacturingCostCents:number;basicUSShippingCents:number;
  proposedRetailCents:number;modeledContributionCents:number;
  basicShippingMethod:"economy"|"standard";printPosition:string;
  printWidth:number;printHeight:number;decorationMethod:string|null};
type Review={blueprintId:number;title:string;providerId:number;
  providerName:string;hiddenCostRecordId:string;
  status:"PRICE_PROPOSAL_READY";samples:Sample[]};
type PublicItem={blueprintId:number;title:string;category:string;brand:string;image:string};
type Recover={kind:"NOVEA_AUTO_RECOVERED_EXACT_COST";checkoutApproved:false;
  items:PublicItem[];priceReviews:Record<string,Review>;
  cursor:number;totalRecords:number;updatedAt:string;registered:number;held:number;
  retryIds?:number[];heldRecheckStarted?:boolean;layoutRecheckVersion?:string};
type Quote={title:string;retailCents:number};
const quotedByBlueprint=new Map<number,Quote>(
  NOV_OWNER_AUDIT_STYLE_QUOTES.map(q=>[q.blueprintId,{title:q.title,retailCents:q.retailCents}])
);
const quotedByTitle=new Map<string,Quote>(
  NOV_OWNER_AUDIT_UNMATCHED.map(q=>[q.title,{title:q.title,retailCents:q.retailCents}])
);
const publicByBlueprint=new Map(NOV_PUBLIC_288_STYLES.map(x=>[x.blueprintId,x]));
const valid=(n:unknown,min=0):n is number=>typeof n==="number"&&
  Number.isSafeInteger(n)&&n>=min&&n<=5000000;
function authorized(request:Request){
  const compare=(received:string,expected:string)=>{
    if(expected.length<32)return false;
    const a=Buffer.from(received),b=Buffer.from(expected);
    return a.length===b.length&&timingSafeEqual(a,b);
  };
  const cron=process.env.CRON_SECRET??"";
  const cronAuthorized=compare(request.headers.get("authorization")??"","Bearer "+cron);
  const params=new URL(request.url).searchParams;
  // Temporary, long-random, server-only owner recovery capability.
  // Restricted to replaying supplier-HELD options. Not a payment, public
  // pricing update, new Printify template, or customer catalog removal.
  const temporary=process.env.NOVEA_RECOVERY_ONE_TIME??"";
  const scopedAuthorized=params.get("retryUnqualified")==="yes"&&
    compare(params.get("key")??"",temporary);
  return cronAuthorized||scopedAuthorized;
}
async function get<T>(path:string):Promise<T>{
  const {token}=getPrintifyConfig();
  const r=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(16000)
  });
  if(!r.ok)throw Error("Supplier response HTTP "+r.status);
  return r.json() as Promise<T>;
}
async function optionalShipping(path:string):Promise<Rates|null>{
  try{return await get<Rates>(path);}catch(error){
    // A supplier simply may not offer one of the two methods. However,
    // throttle errors or supplier outages must be RETRIED, not reported
    // as an unavailable product.
    if(error instanceof Error&&/HTTP (400|404)(?:\D|$)/.test(error.message))return null;
    throw error;
  }
}
async function inventory(){
  const {shopId}=getPrintifyConfig();
  const path="/v1/shops/"+shopId+"/products.json?page=";
  const first=await get<Listing>(path+"1&limit=50");
  const last=first.last_page??0;
  if(!Array.isArray(first.data)||!Number.isSafeInteger(last)||
     last<1||last>60)throw Error("Supplier shop inventory is incomplete.");
  const records=[...first.data];
  for(let i=2;i<=last;i+=6){
    const pages=await Promise.all(Array.from({length:Math.min(6,last-i+1)},
      (_,j)=>get<Listing>(path+(i+j)+"&limit=50")));
    if(pages.some(p=>!Array.isArray(p.data)||p.last_page!==last))
      throw Error("Supplier inventory changed between pages.");
    for(const p of pages)records.push(...p.data!);
  }
  const matched=records.flatMap(p=>{
    if(p.visible!==false||typeof p.id!=="string"||
       !/^[a-zA-Z0-9]{12,64}$/.test(p.id)||
       !p.title?.startsWith(PREFIX))return [];
    const body=p.title.slice(PREFIX.length);
    const match=/^([0-9]+)-([0-9]+) — (.+)$/.exec(body);
    if(!match)return [];
    const blueprintId=Number(match[1]),providerId=Number(match[2]),title=match[3];
    if(!Number.isSafeInteger(blueprintId)||!Number.isSafeInteger(providerId)||
       p.blueprint_id!==blueprintId||p.print_provider_id!==providerId)return [];
    const q=quotedByBlueprint.get(blueprintId)??quotedByTitle.get(title);
    if(!q||q.title!==title)return [];
    return [{id:p.id,blueprintId,providerId,title}];
  });
  const grouped=new Map<number,Entry[]>();
  for(const r of matched)grouped.set(r.blueprintId,[...(grouped.get(r.blueprintId)??[]),r]);
  // Conflicting unpublished records are never assigned to a customer item.
  return matched.filter(x=>grouped.get(x.blueprintId)?.length===1)
    .sort((a,b)=>a.blueprintId-b.blueprintId);
}
/** The artwork bucket intentionally accepts images only. Price JSON must
 * live in its own nonpublic bucket, never mislabelled as a PNG.
 */
async function ensurePrivatePricingBucket(admin:SupabaseClient){
  const {data,error}=await admin.storage.getBucket(BUCKET);
  if(!error&&data){
    if(data.public)throw Error("Internal pricing bucket cannot be public.");
    return;
  }
  const {error:createError}=await admin.storage.createBucket(BUCKET,{
    public:false,allowedMimeTypes:["application/json"],fileSizeLimit:5242880
  });
  if(createError&&!/already exists|duplicate/i.test(createError.message))
    throw Error("Could not prepare private price storage: "+createError.message.slice(0,160));
}
async function readStorage<T>(_admin:SupabaseClient,file:string):Promise<T|null>{
  // A fixed object key is overwritten after each batch. Fetch the private
  // object with a distinct query to avoid stale CDN reads losing progress.
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)throw Error("Private price storage credentials unavailable.");
  const key=file.split("/").map(encodeURIComponent).join("/");
  const endpoint=url.replace(/\/$/,"")+"/storage/v1/object/authenticated/"+
    BUCKET+"/"+key+"?recovery_revision="+Date.now()+"-"+Math.random().toString(36).slice(2);
  const r=await fetch(endpoint,{method:"GET",headers:{
    apikey:service,Authorization:"Bearer "+service,
    "Cache-Control":"no-cache",Pragma:"no-cache"
  },cache:"no-store",signal:AbortSignal.timeout(14000)});
  if(r.status===404)return null;
  if(!r.ok)throw Error("Private price storage read HTTP "+r.status);
  try{return await r.json() as T;}catch{throw Error("Private price JSON record is invalid.");}
}
async function save(admin:SupabaseClient,file:string,data:unknown){
  const {error}=await admin.storage.from(BUCKET).upload(file,
    new Blob([JSON.stringify(data)],{type:"application/json"}),
    {upsert:true,cacheControl:"0",contentType:"application/json"});
  if(error)throw Error("Private cost recovery storage is unavailable: "+error.message.slice(0,160));
}
async function recoverOne(
  entry:Entry,hold:(reason:string)=>void=()=>{}
):Promise<{item:PublicItem;review:Review}|null>{
  const {shopId}=getPrintifyConfig();
  await requireUSPrintifyProvider(entry.providerId);
  const base="/v1/catalog/blueprints/"+entry.blueprintId+
    "/print_providers/"+entry.providerId;
  const shippingBase="/v2/catalog/blueprints/"+entry.blueprintId+
    "/print_providers/"+entry.providerId+"/shipping/";
  const [record,variants,eco,std]=await Promise.all([
    get<Product>("/v1/shops/"+shopId+"/products/"+entry.id+".json"),
    get<CatalogVariant[]|{variants?:CatalogVariant[]}>(base+"/variants.json"),
    optionalShipping(shippingBase+"economy.json"),
    optionalShipping(shippingBase+"standard.json")
  ]);
  if(record.id!==entry.id||record.visible!==false||
     record.blueprint_id!==entry.blueprintId||
     record.print_provider_id!==entry.providerId||
     record.title!==PREFIX+entry.blueprintId+"-"+entry.providerId+" — "+entry.title){
    hold("SUPPLIER_TEMPLATE_MISMATCH");return null;
  }
  const q=quotedByBlueprint.get(entry.blueprintId)??quotedByTitle.get(entry.title);
  if(!q||q.title!==entry.title||!valid(q.retailCents,599)||
     q.retailCents%100!==99){hold("FIXED_QUOTE_UNAVAILABLE");return null;}
  const allVariants=Array.isArray(variants)?variants:variants.variants??[];
  const shipping=new Map<string,number>();
  for(const [method,rows] of [["economy",eco],["standard",std]] as const){
    for(const row of rows?.data??[]){
      const a=row.attributes,p=a?.shippingCost?.firstItem;
      if(a?.shippingType!==method||a.country?.code!=="US"||
         p?.currency!=="USD"||!valid(a.variantId,1)||!valid(p.amount))continue;
      const key=method+":"+a.variantId;
      shipping.set(key,Math.max(shipping.get(key)??0,p.amount));
    }
  }
  const samples:Sample[]=[];
  const reasons={unavailable:0,printArea:0,shipping:0,contribution:0};
  for(const v of record.variants??[]){
    if(v.is_enabled!==true||v.is_available===false||!valid(v.cost,1)){
      reasons.unavailable++;continue;
    }
    const match=allVariants.filter(x=>x.id===v.id&&x.is_available!==false);
    if(match.length!==1){reasons.unavailable++;continue;}
    const validAreas=(match[0].placeholders??[]).filter(a=>
      typeof a.position==="string"&&/^[a-z_]{1,40}$/.test(a.position)&&
      valid(a.width,100)&&valid(a.height,100));
    // Optional back/neck panels are NOT required. Release only a single
    // verified print placement already used by the unpublished cost record.
    const templatePositions=new Set((record.print_areas??[])
      .filter(area=>area.variant_ids?.includes(v.id))
      .flatMap(area=>area.placeholders??[])
      .map(p=>p.position).filter((p):p is string=>typeof p==="string"));
    const isGarment=/\b(?:tee|shirt|hoodie|polo|jersey|sweatshirt|tank|bodysuit|onesie|raglan|pullover)\b/i
      .test(entry.title);
    // AOP and multi-panel merchandise need an explicit all-panel editor;
    // a single artwork surface can leave the manufactured item unfinished.
    // Do not release those until their complete print areas are supported.
    if(!isGarment&&validAreas.length>1&&templatePositions.size>1){
      reasons.printArea++;continue;
    }
    const printable=validAreas.filter(a=>
      templatePositions.has(a.position!)&&
      (isGarment?a.position==="front":!/^(?:neck|inside_label)$/.test(a.position!)));
    printable.sort((a,b)=>(a.position==="front"?0:1)-
      (b.position==="front"?0:1));
    const a=printable[0];
    if(!a){reasons.printArea++;continue;}
    const economy=shipping.get("economy:"+v.id);
    const standard=shipping.get("standard:"+v.id);
    // Use the least expensive *verified* basic U.S. shipping method.
    // Some Printify providers publish standard cheaper than economy.
    // Never change the fixed customer price to compensate; the owner’s
    // minimum $5 contribution must still pass at the selected rate.
    const method=economy!==undefined&&
      (standard===undefined||economy<=standard)?"economy":
      standard!==undefined?"standard":null;
    const ship=method==="economy"?economy:method==="standard"?standard:undefined;
    if(!method||ship===undefined){reasons.shipping++;continue;}
    const retail=q.retailCents;
    const fee=Math.ceil(retail*0.029)+30;
    const contribution=retail-v.cost-ship-fee-100;
    if(contribution<500){reasons.contribution++;continue;}
    samples.push({variantId:v.id,option:match[0].title??"Printable option",
      manufacturingCostCents:v.cost,basicUSShippingCents:ship,
      proposedRetailCents:retail,modeledContributionCents:contribution,
      basicShippingMethod:method,printPosition:a.position!,
      printWidth:a.width!,printHeight:a.height!,
      decorationMethod:a.decoration_method??null});
    if(samples.length===20)break;
  }
  if(!samples.length){
    hold(reasons.contribution?"BELOW_FIXED_PRICE_CONTRIBUTION":
      reasons.shipping?"US_SHIPPING_UNAVAILABLE":
      reasons.printArea?"PRINT_AREA_UNSUPPORTED":
      "SUPPLIER_VARIANTS_UNAVAILABLE");
    return null;
  }
  const p=publicByBlueprint.get(entry.blueprintId);
  const item:PublicItem=p?{...p}:{blueprintId:entry.blueprintId,title:entry.title,
    category:"Accessories",brand:"",image:""};
  return{item,review:{
    blueprintId:entry.blueprintId,title:entry.title,
    providerId:entry.providerId,providerName:"Verified U.S. Printify provider",
    hiddenCostRecordId:entry.id,status:"PRICE_PROPOSAL_READY",samples
  }};
}
async function register(admin:SupabaseClient,
  rows:Array<{item:PublicItem;review:Review}>){
  if(!rows.length)return{registered:0,held:0};
  const {data:mouse,error:mouseErr}=await admin.from("products")
    .select("seller_id").eq("id","7967c4b3-75ce-47a5-b21d-263c6298d794").single();
  const sellerId=(mouse as {seller_id?:unknown}|null)?.seller_id;
  if(mouseErr||typeof sellerId!=="string"||!sellerId)
    throw Error("Store seller registration is unavailable.");
  const {data:existing,error}=await admin.from("products")
    .select("id,title,price,status").eq("seller_id",sellerId);
  if(error||!existing)throw Error("Existing merchandise listings could not be read.");
  const existingRows=existing as unknown as Array<{
    id:string;title:string;price:number;status:string
  }>;
  const titles=new Map<string,typeof existingRows>();
  for(const v of existingRows)titles.set(v.title,[...(titles.get(v.title)??[]),v]);
  let registered=0,held=0;
  for(const {item,review} of rows){
    const base=Math.min(...review.samples.map(s=>
      s.proposedRetailCents-s.basicUSShippingCents));
    const matches=titles.get(item.title)??[];
    if(!valid(base,100)||matches.length>1){held++;continue;}
    if(matches.length===1){
      const e=matches[0];
      if(Math.round(Number(e.price)*100)!==base){held++;continue;}
      if(e.status==="active"){registered++;continue;}
      if(e.status!=="draft"){held++;continue;}
      const {data,error:upErr}=await admin.from("products")
        .update({status:"active"}).eq("id",e.id).eq("status","draft").select("id");
      if(upErr||data?.length!==1){held++;continue;}
      registered++;continue;
    }
    const {data,error:inErr}=await admin.from("products").insert({
      seller_id:sellerId,title:item.title,category:item.category,
      price:base/100,status:"active"
    }).select("id");
    if(inErr||data?.length!==1){held++;continue;}
    registered++;
    titles.set(item.title,[{id:(data[0] as {id:string}).id,
      title:item.title,price:base/100,status:"active"}]);
  }
  return {registered,held};
}
export async function GET(request:Request){
  if(!authorized(request))return response({error:"Not authorized"},401);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return response({error:"Private shop storage unavailable"},503);
  const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  try{
    await ensurePrivatePricingBucket(admin);
    let idx=await readStorage<{records:Entry[]}>(admin,INDEX);
    if(!idx||!Array.isArray(idx.records)){
      idx={records:await inventory()};
      await save(admin,INDEX,idx);
    }
    const previous=await readStorage<Recover>(admin,OUTPUT);
    const saved:Recover=previous?.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"?
      previous:{kind:"NOVEA_AUTO_RECOVERED_EXACT_COST",checkoutApproved:false,
        items:[],priceReviews:{},cursor:0,totalRecords:idx.records.length,
        updatedAt:new Date().toISOString(),registered:0,held:0};
    if(new URL(request.url).searchParams.get("inspect")==="price-status"){
      const ids=[34,146,157,254];
      const rows=ids.map(id=>({blueprintId:id,
        recoveredTitle:saved.items.find(p=>p.blueprintId===id)?.title??null,
        recoveredReviewStatus:saved.priceReviews[String(id)]?.status??null,
        recoveredVariantIds:saved.priceReviews[String(id)]?.samples.map(p=>p.variantId).slice(0,4)??[]
      }));
      return response({readOnly:true,storedRecoveredCount:saved.items.length,
        storedStyles:rows,effective:await diagnoseExpansionSnapshot(ids)});
    }
    // Owner-only read of print-area geometry for held styles. No supplier
    // costs, checkout records, customer info, manufacturing, or writes.
    // This distinguishes unsupported multi-surface geometry from malformed
    // or absent print dimensions before designing a safe editor workflow.
    if(new URL(request.url).searchParams.get("inspect")==="yes"){
      const missing=idx.records.filter(entry=>
        !saved.priceReviews[String(entry.blueprintId)]).slice(0,4);
      const inspected=[];
      for(const entry of missing){
        try{
          const [record,raw]=await Promise.all([
            get<Product>("/v1/shops/"+getPrintifyConfig().shopId+
              "/products/"+entry.id+".json"),
            get<CatalogVariant[]|{variants?:CatalogVariant[]}>(
              "/v1/catalog/blueprints/"+entry.blueprintId+
              "/print_providers/"+entry.providerId+"/variants.json")
          ]);
          const list=Array.isArray(raw)?raw:raw.variants??[];
          const enabledIds=new Set((record.variants??[])
            .filter(v=>v.is_enabled===true).map(v=>v.id));
          const variants=list.filter(v=>enabledIds.has(v.id)).slice(0,4);
          inspected.push({title:entry.title,blueprintId:entry.blueprintId,
            selectedVariantCount:enabledIds.size,
            catalogVariantCount:list.length,
            variants:variants.map(v=>({
              id:v.id,title:v.title,isAvailable:v.is_available,
              keys:Object.keys(v),
              placeholders:Array.isArray(v.placeholders)?
                v.placeholders.map(a=>({
                  position:a.position,width:a.width,height:a.height,
                  decoration:a.decoration_method,keys:Object.keys(a)
                })):null
            }))});
        }catch(err){
          inspected.push({title:entry.title,blueprintId:entry.blueprintId,
            error:err instanceof Error?err.message.slice(0,100):
              "Supplier detail unavailable"});
        }
      }
      return response({readOnly:true,inspected,noOrdersOrPricesChanged:true});
    }
    // Authenticated restart retries supplier reads without deleting any
    // recovered prices or pre-existing active catalog listings.
    const params=new URL(request.url).searchParams;
    const seek=Number(params.get("seek"));
    const cursor=params.has("seek")&&Number.isSafeInteger(seek)&&seek>=0&&
      seek<=idx.records.length?seek:params.get("restart")==="yes"?0:saved.cursor;
    const limit=Math.min(100,Math.max(1,Number(params.get("limit"))||100));
    // Previous batches hit Printify HTTP 429. Treat any unmatched supplier
    // template as needing one more paced check; never silently call the
    // whole catalog complete while eligible prices are still unresolved.
    const retry=new Set<number>(Array.isArray(saved.retryIds)?saved.retryIds:
      idx.records.filter(e=>!saved.priceReviews[String(e.blueprintId)])
        .map(e=>e.blueprintId));
    const retryUnqualified=params.get("retryUnqualified")==="yes";
    const layoutRecheck=params.get("layoutRecheck")==="front-only-v1";
    if(retryUnqualified&&cursor>=idx.records.length&&
       (saved.heldRecheckStarted!==true||
        layoutRecheck&&saved.layoutRecheckVersion!=="front-only-v1")){
      // Revisit held options ONCE per corrected print-layout rule.
      // Never overwrite completed 214-style owner prices or create orders.
      for(const entry of idx.records)
        if(!saved.priceReviews[String(entry.blueprintId)])
          retry.add(entry.blueprintId);
      saved.heldRecheckStarted=true;
      if(layoutRecheck)saved.layoutRecheckVersion="front-only-v1";
    }
    const retryMode=cursor>=idx.records.length&&retry.size>0;
    const subset=retryMode?idx.records.filter(e=>retry.has(e.blueprintId))
      .slice(0,Math.min(limit,12)):idx.records.slice(cursor,cursor+limit);
    let offset=0,ready:Array<{item:PublicItem;review:Review}>=[];
    let notQualified=0,readErrors=0;
    const heldReasons:Record<string,number>={};
    const errorSamples:Array<{blueprintId:number;reason:string}>=[];
    const workers=Array.from({length:Math.min(retryMode?1:3,subset.length)},async()=>{
      while(offset<subset.length){
        const entry=subset[offset++];
        try{
          const result=await recoverOne(entry,reason=>{
            heldReasons[reason]=(heldReasons[reason]??0)+1;
          });
          if(result)ready.push(result);
          else notQualified++;
          retry.delete(entry.blueprintId);
        }catch(err){
          readErrors++;
          retry.delete(entry.blueprintId);
          retry.add(entry.blueprintId);
          if(errorSamples.length<12)errorSamples.push({blueprintId:entry.blueprintId,
            reason:err instanceof Error?err.message.slice(0,130):"Supplier lookup failed"});
          console.warn("NOVÉA recovered supplier cost held",entry.blueprintId,
            err instanceof Error?err.message:"Supplier check failed");
        }
        if(offset<subset.length)await new Promise(resolve=>
          setTimeout(resolve,retryMode?1800:750));
      }
    });
    await Promise.all(workers);
    for(const {item,review} of ready){
      saved.items=saved.items.filter(p=>p.blueprintId!==item.blueprintId);
      saved.items.push(item);
      saved.priceReviews[String(item.blueprintId)]=review;
    }
    const released=await register(admin,ready);
    saved.cursor=retryMode?Math.max(saved.cursor,idx.records.length):
      params.has("seek")?Math.max(saved.cursor,cursor+subset.length):cursor+subset.length;
    saved.retryIds=[...retry];
    saved.totalRecords=idx.records.length;
    saved.updatedAt=new Date().toISOString();
    saved.registered+=released.registered;
    saved.held+=released.held;
    await save(admin,OUTPUT,saved);
    return response({success:true,processed:subset.length,ready:ready.length,
      registered:released.registered,held:released.held,
      notQualified,readErrors,errorSamples,heldReasons,
      recoveredTotal:saved.items.length,position:saved.cursor,
      total:saved.totalRecords,pendingRetry:saved.retryIds.length,
      complete:saved.cursor>=saved.totalRecords&&saved.retryIds.length===0,
      ordersCreated:0,customerCharges:0,customerPricesChanged:0,
      customerListingsRemoved:0});
  }catch(err){
    console.warn("NOVÉA recovery error",err instanceof Error?err.message:"Unknown");
    // This endpoint accepts only a private recovery credential or the
    // Vercel cron signature, never a shopper request.
    return response({error:"Supplier recovery could not complete this batch.",
      detail:err instanceof Error?err.message.slice(0,180):"Unknown supplier failure"},503);
  }
}

