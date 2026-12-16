import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {OWNER_LAST_SIX_SUPPLIERS} from "../../../../lib/owner-last-six-suppliers";
import {getPrintifyConfig} from "../../../../lib/printify";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const PREFIX="NOVÉA INTERNAL FINAL SIX DO NOT PRINT — ";
const INTERNAL_PRICE=19999;
type Variant={id:number;title?:string;cost?:number;is_enabled?:boolean;
 is_available?:boolean;placeholders?:Array<{position?:string;width?:number;
 height?:number;decoration_method?:string}>};
type Variants=Variant[]|{variants?:Variant[]};
type Provider={id?:number;title?:string;location?:{country?:string}};
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>} ;
type Template={id?:string;title?:string;visible?:boolean;
 blueprint_id?:number;print_provider_id?:number;variants?:Variant[]};
type ShopPage={data?:Template[];last_page?:number};
type Upload={id?:string;file_name?:string;width?:number;height?:number;mime_type?:string};
type UploadPage={data?:Upload[];last_page?:number};
const reply=(data:object,status=200)=>NextResponse.json(data,{status,headers});
async function owner(request:Request):Promise<boolean>{
 const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const expected=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!bearer||!expected||!url||!anon)return false;
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(bearer);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===expected;
}
async function read<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/(?:catalog\/|shops\/|uploads(?:\/|\.))/.test(path)||path.includes(".."))
  throw new Error("Unsupported supplier request.");
 const response=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(15000)
 });
 if(!response.ok)throw new Error("Supplier lookup failed (HTTP "+response.status+").");
 return response.json() as Promise<T>;
}
async function existing(shopId:string,token:string):Promise<Template[]>{
 const result:Template[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const list=await read<ShopPage>("/v1/shops/"+shopId+"/products.json?page="+page+"&limit=50",token);
  if(!Array.isArray(list.data)||!Number.isSafeInteger(list.last_page)||(list.last_page??0)<1)
   throw new Error("Internal supplier inventory cannot be verified.");
  result.push(...list.data.filter(p=>p.title?.startsWith(PREFIX)));
  if(page>=list.last_page!)return result;
 }
 throw new Error("Shop exceeds the safe internal inventory scan cap.");
}
async function imageId(token:string):Promise<string>{
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const list=await read<UploadPage>("/v1/uploads.json?page="+page+"&limit=50",token);
  if(!Array.isArray(list.data)||!Number.isSafeInteger(list.last_page))
   throw new Error("Internal placeholder inventory is unavailable.");
  const found=list.data.find(x=>x.file_name===TEMPLATE_IMAGE_NAME&&
    x.mime_type==="image/png"&&x.width===1536&&x.height===1536&&!!x.id);
  if(found?.id)return found.id;
  if(page>=list.last_page!)break;
 }
 const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
  method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
  body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,contents:internalTemplateImageBase64()}),
  cache:"no-store",signal:AbortSignal.timeout(30000)
 });
 if(!response.ok)throw new Error("Supplier rejected the internal DO NOT PRINT artwork.");
 const uploaded=await response.json() as Upload;
 if(!uploaded.id||uploaded.file_name!==TEMPLATE_IMAGE_NAME||
   uploaded.mime_type!=="image/png"||uploaded.width!==1536||uploaded.height!==1536)
  throw new Error("Internal placeholder has unexpected dimensions.");
 return uploaded.id;
}
function retail(cost:number,shipping:number):{retailCents:number;profitCents:number}|null{
 if(!Number.isSafeInteger(cost)||cost<=0||
    !Number.isSafeInteger(shipping)||shipping<0)return null;
 for(let whole=1;whole<=299;whole++){
  const total=whole*100-1;
  const fee=Math.ceil(total*.029)+30;
  const profit=total-cost-shipping-fee;
  if(profit>=500)return {retailCents:total,profitCents:profit};
 }
 return null;
}
/** Owner-only, no-purchase preparation of at most two hidden records per request.
 * No published Printify products, Stripe sessions, store registrations,
 * customer orders, production authorizations, or transfers of user artwork.
 */
export async function POST(request:Request){
 if(!(await owner(request)))return reply({error:"Sign in as NOVÉA owner first."},403);
 const body=await request.json().catch(()=>null);
 const offset=body?.offset;
 if(body?.confirmed!=="prepare_six_hidden_cost_records_only"||
    body?.expectedCount!==6||!Number.isSafeInteger(offset)||
    offset<0||offset>=OWNER_LAST_SIX_SUPPLIERS.length||offset%2!==0)
  return reply({error:"The selected product batch requires explicit owner approval."},400);
 try{
  const {shopId,token}=getPrintifyConfig();
  const known=await existing(shopId,token);
  const results=[];
  let placeholder:string|null=null;
  for(const item of OWNER_LAST_SIX_SUPPLIERS.slice(offset,offset+2)){
   const title=PREFIX+item.title+" — "+item.blueprintId+"-"+item.providerId;
   try{
    const base="/catalog/blueprints/"+item.blueprintId+"/print_providers/"+item.providerId;
    const [provider,raw,rates]=await Promise.all([
      read<Provider>("/v1/catalog/print_providers/"+item.providerId+".json",token),
      read<Variants>("/v1"+base+"/variants.json",token),
      read<Rates>("/v2"+base+"/shipping/"+item.shippingMethod+".json",token)
    ]);
    if(provider.id!==item.providerId||provider.location?.country!=="US")
      throw new Error("Fixed supplier's US address no longer verified.");
    const all=Array.isArray(raw)?raw:raw.variants??[];
    const current=all.filter(v=>item.variantIds.some(id=>id===v.id)&&v.is_available!==false);
    const positions=current.map(v=>v.placeholders??[]);
    if(!current.length||current.length!==item.variantIds.length||
       positions.some(p=>!p.length||p.length>8)||
       !positions[0].every(a=>a.position&&
         /^[a-z_]+$/.test(a.position)&&Number.isSafeInteger(a.width)&&
         Number.isSafeInteger(a.height)&&(a.width??0)>=100&&(a.height??0)>=100))
      throw new Error("Required Printify variants or print positions are missing.");
    const shape=(v:Variant)=>JSON.stringify((v.placeholders??[]).map(a=>({
      position:a.position,width:a.width,height:a.height,
      decoration_method:a.decoration_method??null
    })));
    const signature=shape(current[0]);
    if(current.some(v=>shape(v)!==signature))
      throw new Error("The requested color/finish options have different print areas.");
    const shipping=new Map<number,number>();
    for(const row of rates.data??[]){
      const a=row.attributes,c=a?.shippingCost?.firstItem;
      if(a?.shippingType!==item.shippingMethod||a.country?.code!=="US"||
         c?.currency!=="USD"||!Number.isSafeInteger(c.amount)||
         (c.amount??-1)<0||!Number.isSafeInteger(a.variantId))continue;
      shipping.set(a.variantId!,Math.max(shipping.get(a.variantId!)??0,c.amount!));
    }
    if(current.some(v=>!shipping.has(v.id)||shipping.get(v.id)!>item.maxShippingCents))
      throw new Error("Exact US variant shipping no longer meets the previous quote.");
    let record:Template;
    const copies=known.filter(p=>p.title===title);
    if(copies.length>1)throw new Error("Duplicate hidden supplier templates must be reviewed.");
    if(copies.length===1){
      record=copies[0];
      if(!record.id||record.visible!==false||record.blueprint_id!==item.blueprintId||
         record.print_provider_id!==item.providerId||
         current.some(v=>!record.variants?.some(r=>r.id===v.id&&r.is_enabled===true)))
        throw new Error("Previous hidden record no longer matches exact approved supplier.");
    }else{
      if(!placeholder)placeholder=await imageId(token);
      const printAreas=(current[0].placeholders??[]).map(a=>({
        position:a.position!,
        ...(a.decoration_method?{decoration_method:a.decoration_method}:{}),
        images:[{id:placeholder!,x:0.5,y:0.5,scale:1,angle:0}]
      }));
      const payload={
        title,visible:false,
        description:"NOVÉA INTERNAL COST RESEARCH. DO NOT PRINT OR PUBLISH. Not customer artwork. $199.99 is a placeholder, NOT a retail price.",
        blueprint_id:item.blueprintId,print_provider_id:item.providerId,
        variants:current.map(v=>({id:v.id,price:INTERNAL_PRICE,is_enabled:true})),
        print_areas:[{variant_ids:current.map(v=>v.id),placeholders:printAreas}]
      };
      const response=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
        method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",
          "User-Agent":"NOVEA-Final-Six-Internal-Cost-Research"},
        cache:"no-store",body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)
      });
      if(!response.ok)throw new Error("Printify rejected the hidden record (HTTP "+response.status+").");
      record=await response.json() as Template;
      if(!record.id||record.visible!==false||record.blueprint_id!==item.blueprintId||
         record.print_provider_id!==item.providerId)
        throw new Error("Printify returned an unexpected hidden template.");
    }
    const readCosts=(template:Template)=>current.map(v=>{
      const matching=template.variants?.filter(r=>r.id===v.id&&r.is_enabled===true&&
        r.is_available!==false&&Number.isSafeInteger(r.cost)&&(r.cost??0)>0)??[];
      const cost=matching.length===1?matching[0].cost!:null;
      const rate=shipping.get(v.id)!;
      const price=cost===null?null:retail(cost,rate);
      return {
        variantId:v.id,option:v.title??"Supplier option",
        printAreas:v.placeholders?.map(p=>({position:p.position,width:p.width,
          height:p.height,decorationMethod:p.decoration_method??null})),
        shippingMethod:item.shippingMethod,basicUSShippingCents:rate,
        productionCostCents:cost,proposedRetailCents:price?.retailCents??null,
        modeledContributionCents:price?.profitCents??null
      };
    });
    let variants=readCosts(record);
    if(variants.some(v=>v.productionCostCents===null)&&record.id){
      const fresh=await read<Template>("/v1/shops/"+shopId+"/products/"+
        encodeURIComponent(record.id)+".json",token);
      variants=readCosts(fresh);
    }
    results.push({title:item.title,category:item.category,blueprintId:item.blueprintId,
      providerId:item.providerId,providerName:provider.title??"Printify supplier",
      providerAddressCountry:"US",status:variants.every(v=>v.proposedRetailCents!==null)?
        "COSTS_FOUND_NOT_FOR_SALE":"HOLD — missing exact cost",
      hiddenTemplate:true,variants,
      requiresUSFactoryOriginConfirmation:true});
   }catch(err){
    results.push({title:item.title,blueprintId:item.blueprintId,status:"HOLD",
      reason:err instanceof Error?err.message.slice(0,170):
        "Printify cost preparation could not be verified."});
   }
  }
  return reply({results,processed:results.length,total:OWNER_LAST_SIX_SUPPLIERS.length,offset,
    hiddenInternalRecordsOnly:true,storefrontActivated:false,
    noPayments:true,noProduction:true,ownerPriceApprovalPending:true,
    note:"US provider return address and shipping are verified, NOT US manufacturing certification. Prices are proposals only."});
 }catch(err){
  return reply({error:err instanceof Error?err.message.slice(0,160):
    "Printify inventory is unavailable."},503);
 }
}
