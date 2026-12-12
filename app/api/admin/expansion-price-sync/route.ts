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
const BUCKET="customer-artwork";
const FILE="internal/owner-pricing/expansion-288.json";
const validId=(n:unknown)=>Number.isSafeInteger(n)&&typeof n==="number"&&n>0;
const cents=(n:unknown,min=0)=>Number.isSafeInteger(n)&&typeof n==="number"&&n>=min&&n<=5000000;
const clean=(v:unknown,max=160)=>typeof v==="string"?v.trim().slice(0,max):"";
type Item={blueprintId:number;title:string;brand:string;category:string;image:string;source:string};
type Audit={blueprintId:number;status:string;usProviderId:number|null;usProviderName:string|null;reason:string};
type PriceResult={blueprintId:number;title:string;providerId:number;providerName:string;
  status:string;reason:string;pricedVariants:number;samples:Array<{variantId:number;
  option:string;manufacturingCostCents:number;basicUSShippingCents:number;
  proposedRetailCents:number;modeledContributionCents:number}>};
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
  if(!Array.isArray(src.items)||src.items.length!==288||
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
    if(q.samples.length>20)return null;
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
      samples.push({variantId:variantId as number,option:clean(s.option,240),
        manufacturingCostCents:cost as number,basicUSShippingCents:shipping as number,
        proposedRetailCents:retail as number,modeledContributionCents:modeled as number});
    }
    if(priced&&samples.length===0)return null;
    if(priced){quotedStyles++;quotedOptions+=samples.length;}
    priceReviews[key]={blueprintId:id,title:items.find(p=>p.blueprintId===id)!.title,
      providerId,providerName:clean(q.providerName,150),
      status:clean(q.status,80),reason:clean(q.reason,420),
      pricedVariants:samples.length,samples};
  }
  return {version:1,kind:"NOVEA_OWNER_PRICING_PRELIMINARY_ONLY",
    checkoutApproved:false,pricingGoalContributionCents:500,
    currency:"USD",items,audits,priceReviews,quotedStyles,quotedOptions};
}
export async function POST(request:Request){
  const admin=await clients(request);
  if(!admin)return reply({error:"NOVÉA owner sign-in required."},403);
  const raw=await request.text();
  if(raw.length>1200000)return reply({error:"Pricing report is too large."},413);
  let input:unknown;
  try{input=JSON.parse(raw);}catch{return reply({error:"Invalid price report."},400);}
  const data=normalize(input);
  if(!data)return reply({error:"Pricing data does not match the audited product IDs, U.S. supplier, or $5 pricing rules."},400);
  if(data.quotedStyles<1)return reply({error:"No verified price proposals were supplied."},400);
  // Owner browser save only, never an update to sellable merchandise prices.
  const payload=JSON.stringify({...data,savedAt:new Date().toISOString()});
  const {error}=await admin.storage.from(BUCKET).upload(FILE,
    new Blob([payload],{type:"application/json"}),{
      contentType:"application/json",upsert:true,cacheControl:"0"});
  if(error)return reply({error:"Private pricing storage was unavailable: "+error.message},503);
  return reply({saved:true,quotedStyles:data.quotedStyles,quotedOptions:data.quotedOptions,
    items:data.items.length,checkoutApproved:false});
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
       saved.items.length!==288)return reply({saved:false,quoteData:null},500);
    return reply({saved:true,quoteData:saved});
  }catch{return reply({error:"Stored owner pricing data could not be read."},503);}
}
