import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

/** Private owner-only price proposals. Never used to authorize customer
 * checkout, manufacturing, merchandise allowlists or fulfillment.
 * Storage is the already-private customer-artwork bucket: one isolated
 * internal pricing JSON document, accessed with service-role on the server.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const reply=(v:object,status=200)=>NextResponse.json(v,{status,headers});
const BUCKET="novea-private-pricing";
const FILE="internal/owner-pricing/expansion-106.json";
const validId=(n:unknown)=>Number.isSafeInteger(n)&&typeof n==="number"&&n>0;
const cents=(n:unknown,min=0)=>Number.isSafeInteger(n)&&typeof n==="number"&&n>=min&&n<=5000000;
const clean=(v:unknown,max=160)=>typeof v==="string"?v.trim().slice(0,max):"";
type Item={blueprintId:number;title:string;brand:string;category:string;image:string;source:string};
type Audit={blueprintId:number;status:string;usProviderId:number|null;usProviderName:string|null;reason:string};
type PriceResult={blueprintId:number;title:string;providerId:number;providerName:string;
  hiddenCostRecordId:string|null;
  status:string;reason:string;pricedVariants:number;samples:Array<{variantId:number;
  option:string;manufacturingCostCents:number;basicUSShippingCents:number;
  proposedRetailCents:number;modeledContributionCents:number;
  basicShippingMethod:"economy"|"standard"|null;
  printPosition:string|null;printWidth:number|null;printHeight:number|null;
  decorationMethod:string|null}>};
async function clients(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ownerEmail=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!service||!ownerEmail||!token)return null;
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user?.email_confirmed_at||
    user.email?.trim().toLowerCase()!==ownerEmail)return null;
  return createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
}
function normalize(body:unknown){
  if(!body||typeof body!=="object"||Array.isArray(body))return null;
  const src=body as Record<string,unknown>;
  if(!Array.isArray(src.items)||src.items.length!==106||
     !src.audits||typeof src.audits!=="object"||Array.isArray(src.audits)||
     !src.priceReviews||typeof src.priceReviews!=="object"||
     Array.isArray(src.priceReviews))return null;
  const ids=new Set<number>(),items:Item[]=[];
  for(const row of src.items){
    if(!row||typeof row!=="object"||Array.isArray(row))return null;
    const r=row as Record<string,unknown>,id=r.blueprintId;
    if(!validId(id)||ids.has(id as number)||!clean(r.title)||!clean(r.category))return null;
    ids.add(id as number);
    items.push({blueprintId:id as number,title:clean(r.title),
      brand:clean(r.brand),category:clean(r.category),
      image:clean(r.image,500),source:clean(r.source,500)});
  }
  const audits:Record<string,Audit>={};
  for(const [key,value] of Object.entries(src.audits)){
    if(!value||typeof value!=="object"||Array.isArray(value))continue;
    const a=value as Record<string,unknown>,id=Number(key);
    if(!ids.has(id)||a.blueprintId!==id)continue;
    audits[key]={blueprintId:id,status:clean(a.status,80),
      usProviderId:validId(a.usProviderId)?a.usProviderId as number:null,
      usProviderName:clean(a.usProviderName,140)||null,
      reason:clean(a.reason,400)};
  }
  const priceReviews:Record<string,PriceResult>={};
  let quotedOptions=0,quotedStyles=0;
  for(const [key,value] of Object.entries(src.priceReviews)){
    if(!value||typeof value!=="object"||Array.isArray(value))continue;
    const q=value as Record<string,unknown>,id=Number(key);
    if(!ids.has(id)||q.blueprintId!==id||!Array.isArray(q.samples))continue;
    const providerId=validId(q.providerId)?q.providerId as number:0;
    const priced=q.status==="PRICE_PROPOSAL_READY";
    const audited=audits[key]?.usProviderId;
    if(priced&&(!providerId||!audited||audited!==providerId))return null;
    const samples:PriceResult["samples"]=[],unique=new Set<number>();
    if(q.samples.length>10000)return null;
    for(const candidate of q.samples){
      if(!candidate||typeof candidate!=="object"||Array.isArray(candidate))return null;
      const s=candidate as Record<string,unknown>;
      const variantId=s.variantId,cost=s.manufacturingCostCents,
        shipping=s.basicUSShippingCents,retail=s.proposedRetailCents,
        modeled=s.modeledContributionCents;
      if(!validId(variantId)||!cents(cost,1)||!cents(shipping)||
         !cents(retail,1)||!cents(modeled)||unique.has(variantId as number))return null;
      const card=Math.ceil((retail as number)*.029)+30;
      const calculated=(retail as number)-(cost as number)-(shipping as number)-card-100;
      if((retail as number)%100!==99||modeled!==calculated||calculated<500)return null;
      unique.add(variantId as number);
      const shippingMethod=s.basicShippingMethod==="economy"||
        s.basicShippingMethod==="standard"?s.basicShippingMethod:null;
      const printPosition=/^[a-z_]{1,40}$/.test(clean(s.printPosition,40))
        ?clean(s.printPosition,40):null;
      const printWidth=cents(s.printWidth,100)?s.printWidth as number:null;
      const printHeight=cents(s.printHeight,100)?s.printHeight as number:null;
      samples.push({variantId:variantId as number,option:clean(s.option,240),
        manufacturingCostCents:cost as number,basicUSShippingCents:shipping as number,
        proposedRetailCents:retail as number,modeledContributionCents:modeled as number,
        basicShippingMethod:shippingMethod,
        printPosition,printWidth,printHeight,
        decorationMethod:clean(s.decorationMethod,50)||null});
    }
    if(priced&&samples.length===0)return null;
    if(priced){quotedStyles++;quotedOptions+=samples.length;}
    priceReviews[key]={blueprintId:id,title:items.find(p=>p.blueprintId===id)!.title,
      providerId,providerName:clean(q.providerName,150),
      hiddenCostRecordId:typeof q.hiddenCostRecordId==="string"&&
        /^[a-zA-Z0-9]{12,64}$/.test(q.hiddenCostRecordId)?
          q.hiddenCostRecordId:null,
      status:clean(q.status,80),reason:clean(q.reason,420),
      pricedVariants:samples.length,samples};
  }
  return {version:1,kind:"NOVEA_OWNER_PRICING_PRELIMINARY_ONLY",
    checkoutApproved:false,pricingGoalContributionCents:500,
    currency:"USD",items,audits,priceReviews,quotedStyles,quotedOptions};
}
/** Owner authorized public registration. Existing live merchandise is
 * never repriced or deleted; an existing title/price conflict stays on hold.
 * Payment still requires a current matching exact supplier SKU, print layout,
 * U.S. shipping, customer art, seller listing and payment/webhook checks.
 */
async function registerOwnerRelease(
  admin:NonNullable<Awaited<ReturnType<typeof clients>>>,
  data:NonNullable<ReturnType<typeof normalize>>
){
  const {data:mouse,error:mouseError}=await admin.from("products")
    .select("seller_id").eq("id","7967c4b3-75ce-47a5-b21d-263c6298d794").single();
  const sellerId=(mouse as {seller_id?:unknown}|null)?.seller_id;
  if(mouseError||typeof sellerId!=="string"||!sellerId)
    throw Error("NOVÉA seller record is missing.");
  const {data:existing,error:readError}=await admin.from("products")
    .select("id,title,price,status").eq("seller_id",sellerId);
  if(readError||!existing)throw Error("Existing active products could not be checked.");
  const byTitle=new Map<string,typeof existing>();
  for(const record of existing){
    const rows=byTitle.get(record.title)??[];
    rows.push(record);byTitle.set(record.title,rows);
  }
  const incoming=data.items.flatMap(item=>{
    const review=data.priceReviews[String(item.blueprintId)];
    if(!review||review.status!=="PRICE_PROPOSAL_READY"||
       !review.hiddenCostRecordId||!review.samples.length)return [];
    const bases=review.samples.map(s=>s.proposedRetailCents-s.basicUSShippingCents);
    const priceCents=Math.min(...bases);
    if(!Number.isSafeInteger(priceCents)||priceCents<100)return [];
    return[{title:item.title,category:item.category,priceCents}];
  });
  const duplicates=new Set<string>();
  for(const candidate of incoming){
    if(incoming.filter(x=>x.title===candidate.title).length>1)
      duplicates.add(candidate.title);
  }
  const holds:string[]=[],creates:Array<{
    seller_id:string;title:string;category:string;price:number;status:string
  }>=[],activates:string[]=[];
  for(const row of incoming){
    if(duplicates.has(row.title)){holds.push(row.title);continue;}
    const existingRows=byTitle.get(row.title)??[];
    if(existingRows.length>1){holds.push(row.title);continue;}
    if(existingRows.length===1){
      const old=existingRows[0];
      if(Math.round(Number(old.price)*100)!==row.priceCents||
         !["active","draft"].includes(old.status)){
        holds.push(row.title);continue;
      }
      if(old.status==="draft")activates.push(old.id);
    }else creates.push({seller_id:sellerId,title:row.title,
      category:row.category,price:row.priceCents/100,status:"active"});
  }
  let inserted=0,activated=0;
  for(let start=0;start<creates.length;start+=30){
    const batch=creates.slice(start,start+30);
    const {data:added,error}=await admin.from("products").insert(batch)
      .select("id");
    if(error||added?.length!==batch.length)
      throw Error("Registration needs reconciliation; do not retry blindly.");
    inserted+=batch.length;
  }
  for(let start=0;start<activates.length;start+=30){
    const batch=activates.slice(start,start+30);
    const {data:changed,error}=await admin.from("products")
      .update({status:"active"}).eq("seller_id",sellerId)
      .in("id",batch).eq("status","draft").select("id");
    if(error||changed?.length!==batch.length)
      throw Error("Existing product activation requires reconciliation.");
    activated+=batch.length;
  }
  return {inserted,activated,unchanged:incoming.length-inserted-activated-holds.length,
    held:holds.length,heldNames:holds.slice(0,12)};
}

export async function POST(request:Request){
  const admin=await clients(request);
  if(!admin)return reply({error:"NOVÉA owner sign-in required."},403);
  const raw=await request.text();
  if(new TextEncoder().encode(raw).length>4000000)return reply({error:"Pricing report is too large."},413);
  let input:unknown;
  try{input=JSON.parse(raw);}catch{return reply({error:"Invalid price report."},400);}
  const data=normalize(input);
  if(!data)return reply({error:"Pricing data does not match the audited product IDs, U.S. supplier, or $5 pricing rules."},400);
  if(data.quotedStyles!==106||Object.values(data.priceReviews).some(q=>!q.hiddenCostRecordId||q.samples.some(s=>!s.basicShippingMethod)))return reply({error:"No verified price proposals were supplied."},400);
  // Ensure the confidential pricing bucket accepts JSON. The artwork
  // bucket deliberately permits only images and cannot hold these records.
  const bucket=await admin.storage.getBucket(BUCKET);
  if(bucket.error||!bucket.data){
    const {error:created}=await admin.storage.createBucket(BUCKET,{
      public:false,allowedMimeTypes:["application/json"],fileSizeLimit:5242880
    });
    if(created&&!/already exists|duplicate/i.test(created.message))
      return reply({error:"Could not create confidential price storage."},503);
  }else if(bucket.data.public){
    return reply({error:"Confidential price storage is not private."},503);
  }
  // Separate approved batch; never overwrite the original 288.
  const payload=JSON.stringify({...data,savedAt:new Date().toISOString()});
  const {error}=await admin.storage.from(BUCKET).upload(FILE,
    new Blob([payload],{type:"application/json"}),{
      contentType:"application/json",upsert:true,cacheControl:"0"});
  if(error)return reply({error:"Private pricing storage was unavailable: "+error.message},503);
  try{
    const release=await registerOwnerRelease(admin,data);
    return reply({saved:true,quotedStyles:data.quotedStyles,quotedOptions:data.quotedOptions,
      items:data.items.length,ownerRelease:true,registered:release,
      printifyOrdersCreated:0,paymentsCreated:0});
  }catch(e){
    return reply({saved:true,quotedStyles:data.quotedStyles,quotedOptions:data.quotedOptions,
      items:data.items.length,registered:false,
      registrationNeedsReview:e instanceof Error?e.message:"Seller registration unavailable",
      printifyOrdersCreated:0,paymentsCreated:0});
  }
}
export async function GET(request:Request){
  const admin=await clients(request);
  if(!admin)return reply({error:"NOVÉA owner sign-in required."},403);
  const {data,error}=await admin.storage.from(BUCKET).download(FILE);
  if(error||!data)return reply({saved:false,quoteData:null},200);
  try{
    const saved=JSON.parse(await data.text());
    if(saved?.kind!=="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"||
       saved?.checkoutApproved!==false||!Array.isArray(saved.items)||
       saved.items.length!==106)return reply({saved:false,quoteData:null},500);
    return reply({saved:true,quoteData:saved});
  }catch{return reply({error:"Stored owner pricing data could not be read."},503);}
}
