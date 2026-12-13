import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {createHash,timingSafeEqual} from "node:crypto";
import {getPrintifyConfig} from "../../../../lib/printify";
import {NOV_PUBLIC_288_STYLES} from "../../../../lib/nov-public-288-styles";

/** Daily comparison of current Printify costs/shipping with NOVÉA's
 * fixed customer prices. NEVER changes retail, hides listings, sends
 * customer charges, or creates Printify products/orders.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const SOURCE="internal/owner-pricing/expansion-288.json";
const RECOVERED="internal/owner-pricing/auto-recovered-288.json";
const DESTINATION="internal/owner-pricing/daily-fixed-price-report.json";
const BUCKET="novea-private-pricing";
const LIMIT_MS=210000;
const PROGRESS="internal/owner-pricing/daily-fixed-price-progress.json";
const pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
class SupplierRateLimit extends Error {}
const reply=(v:object,status=200)=>NextResponse.json(v,{
  status,headers:{"Cache-Control":"private, no-store"}
});
type Variant={
  variantId:number;option:string;
  manufacturingCostCents:number;basicUSShippingCents:number;
  proposedRetailCents:number;modeledContributionCents:number;
  basicShippingMethod?:"standard"|"economy"|null
};
type Review={blueprintId:number;providerId:number;hiddenCostRecordId?:string|null;
  status:string;samples:Variant[]};
type Saved={kind?:string;checkoutApproved?:boolean;
  items?:Array<{blueprintId:number;title:string}>;
  priceReviews?:Record<string,Review>};
type ShopProduct={id?:string;blueprint_id?:number;print_provider_id?:number;
  variants?:Array<{id:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>};
type Shipping={data?:Array<{attributes?:{variantId?:number;
  country?:{code?:string};shippingType?:string;
  shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>};
type Issue={title:string;blueprintId:number;variantId:number;option:string;
  reason:string;fixedRetailCents:number;currentCostCents?:number;
  currentUSShippingCents?:number};
const isCents=(v:unknown):v is number=>typeof v==="number"&&
  Number.isSafeInteger(v)&&v>=0&&v<5000000;
function authorized(request:Request){
  const secret=process.env.CRON_SECRET;
  if(!secret||secret.length<32)return false;
  const supplied=Buffer.from(request.headers.get("authorization")??"");
  const expected=Buffer.from("Bearer "+secret);
  return supplied.length===expected.length&&timingSafeEqual(supplied,expected);
}
async function supplier<T>(path:string):Promise<T>{
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(13000)
  });
  if(response.status===429)throw new SupplierRateLimit("Printify rate limit reached; resume later.");
  if(!response.ok)throw Error("Printify read HTTP "+response.status);
  return response.json() as Promise<T>;
}
async function checkStyle(
  item:{blueprintId:number;title:string},review:Review
):Promise<{checked:number;ok:number;issues:Issue[]}>{
  const initial={checked:0,ok:0,issues:[] as Issue[]};
  const productId=review.hiddenCostRecordId;
  if(!productId||!/^[a-zA-Z0-9]{12,64}$/.test(productId)||!review.providerId)
    return{...initial,issues:review.samples.map(sample=>({
      title:item.title,blueprintId:item.blueprintId,variantId:sample.variantId,
      option:sample.option,reason:"EXACT_RECORD_MISSING",
      fixedRetailCents:sample.proposedRetailCents}))};
  const groups=[...new Set(review.samples.map(v=>v.basicShippingMethod)
    .filter((v):v is "economy"|"standard"=>v==="economy"||v==="standard"))];
  const data:(ShopProduct|Shipping)[]=[];
  data.push(await supplier<ShopProduct>(`/v1/shops/${getPrintifyConfig().shopId}/products/${productId}.json`));
  for(const method of groups){
    await pause(1100);
    data.push(await supplier<Shipping>(`/v2/catalog/blueprints/${item.blueprintId}/print_providers/${review.providerId}/shipping/${method}.json`));
  }
  const product=data[0] as ShopProduct;
  if(product.id!==productId||product.blueprint_id!==item.blueprintId||
     product.print_provider_id!==review.providerId)
    throw Error("Cost record no longer matches the fixed supplier.");
  const shipping=new Map<string,number>();
  groups.forEach((method,index)=>{
    const rateData=data[index+1] as Shipping;
    for(const row of rateData.data??[]){
      const a=row.attributes,cost=a?.shippingCost?.firstItem?.amount;
      if(a?.country?.code==="US"&&a.shippingType===method&&
         a.shippingCost?.firstItem?.currency==="USD"&&
         isCents(a.variantId)&&isCents(cost)){
        const key=method+":"+a.variantId;
        shipping.set(key,Math.max(shipping.get(key)??0,cost));
      }
    }
  });
  for(const sample of review.samples){
    const fixed=sample.proposedRetailCents;
    const v=(product.variants??[]).filter(x=>x.id===sample.variantId);
    const method=sample.basicShippingMethod;
    let reason="";
    const live=v.length===1?v[0]:null;
    const actualCost=live?.cost;
    const actualShipping=method?shipping.get(method+":"+sample.variantId):undefined;
    if(!live||live.is_enabled!==true||live.is_available===false||
       !isCents(actualCost)||actualCost<1)reason="OPTION_UNAVAILABLE";
    else if(!method||!isCents(actualShipping))reason="US_SHIPPING_NOT_FOUND";
    else if(!isCents(fixed)||fixed%100!==99)reason="FIXED_PRICE_INVALID";
    else {
      const fee=Math.ceil(fixed*.029)+30;
      const margin=fixed-actualCost-actualShipping-fee-100;
      if(margin<500)reason="BELOW_5_DOLLAR_TARGET";
      else if(actualCost!==sample.manufacturingCostCents||
              actualShipping!==sample.basicUSShippingCents)
        reason="SUPPLIER_COST_OR_SHIPPING_CHANGED";
    }
    initial.checked++;
    if(!reason){initial.ok++;continue;}
    initial.issues.push({title:item.title,blueprintId:item.blueprintId,
      variantId:sample.variantId,option:sample.option,reason,
      fixedRetailCents:fixed,
      ...(isCents(actualCost)?{currentCostCents:actualCost}:{}),
      ...(isCents(actualShipping)?{currentUSShippingCents:actualShipping}:{})});
  }
  return initial;
}
export async function GET(request:Request){
  if(!authorized(request))return reply({error:"Unauthorized."},401);
  return runCheck();
}
export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!email||!token)return reply({error:"Owner sign-in required."},403);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==email)return reply({error:"Owner sign-in required."},403);
  return runCheck();
}
async function runCheck(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return reply({error:"Supplier review storage is unavailable."},503);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const startedAt=new Date().toISOString();
  // Read both owner-synced and server-recovered exact supplier quotes.
  // The owner audit and recovered 214-style collection are not mutually
  // exclusive; choosing only one silently skipped sellable products.
  async function read(path:string):Promise<Saved|null>{
    const {data,error}=await admin.storage.from(BUCKET).download(path);
    if(error||!data)return null;
    try{return JSON.parse(await data.text()) as Saved;}catch{return null;}
  }
  const [rawOwner,rawRecovered]=await Promise.all([read(SOURCE),read(RECOVERED)]);
  const owner=rawOwner?.kind==="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"&&
    rawOwner.checkoutApproved===false&&rawOwner.items?.length===288&&
    rawOwner.priceReviews?rawOwner:null;
  const recovered=rawRecovered?.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"&&
    rawRecovered.checkoutApproved===false&&
    Array.isArray(rawRecovered.items)&&rawRecovered.items.length>0&&
    rawRecovered.priceReviews?rawRecovered:null;
  const reviewed:Record<string,Review>={...(owner?.priceReviews??{})};
  const byId=new Map<number,{blueprintId:number;title:string}>();
  const byTitle=new Map<string,number>();
  for(const item of owner?.items??[]){
    if(!Number.isSafeInteger(item.blueprintId)||item.blueprintId<1||
       typeof item.title!=="string"||!item.title.trim())continue;
    if(!byId.has(item.blueprintId)){
      byId.set(item.blueprintId,item);
      byTitle.set(item.title.toLowerCase(),item.blueprintId);
    }
  }
  for(const item of recovered?.items??[]){
    if(!Number.isSafeInteger(item.blueprintId)||item.blueprintId<1||
       typeof item.title!=="string"||!item.title.trim())continue;
    const review=recovered?.priceReviews?.[String(item.blueprintId)];
    if(!review||review.status!=="PRICE_PROPOSAL_READY"||
       review.blueprintId!==item.blueprintId||
       !Array.isArray(review.samples)||!review.samples.length)continue;
    const old=byId.get(item.blueprintId);
    if(old&&old.title!==item.title)continue;
    if(!old){
      // Do not merge unrelated supplier blueprints with an existing
      // checkout listing that happens to use the same product title.
      if(byTitle.has(item.title.toLowerCase()))continue;
      byId.set(item.blueprintId,item);
      byTitle.set(item.title.toLowerCase(),item.blueprintId);
    }
    const original=reviewed[String(item.blueprintId)];
    if(!original||original.status!=="PRICE_PROPOSAL_READY"||
       !Array.isArray(original.samples)||!original.samples.length)
      reviewed[String(item.blueprintId)]=review;
  }
  const rows=[...byId.values()];
  const sourceReady=!!owner||!!recovered;
  const eligible=rows.flatMap(item=>{
    const q=reviewed[String(item.blueprintId)];
    return q?.status==="PRICE_PROPOSAL_READY"&&
      Array.isArray(q.samples)&&q.samples.length?
      [{item,review:q}]:[];
  });
  const allSamples=eligible.reduce((n,v)=>n+v.review.samples.length,0);
  const fingerprint=createHash("sha256").update(JSON.stringify(eligible)).digest("hex");
  type Progress={fingerprint:string;startedAt:string;results:Record<string,{checked:number;ok:number;issues:Issue[]}>};
  let progress:Progress={fingerprint,startedAt,results:{}};
  const {data:prior}=await admin.storage.from(BUCKET).download(PROGRESS);
  if(prior){
    try{
      const saved=JSON.parse(await prior.text()) as Progress;
      if(saved.fingerprint===fingerprint&&saved.results&&
         Date.now()-Date.parse(saved.startedAt)<86400000&&
         Object.keys(saved.results).length<eligible.length)progress=saved;
    }catch{}
  }
  let stylesFailed=0;
  const begin=Date.now();
  const failedIssues:Issue[]=[];
  if(sourceReady){
    for(const entry of eligible){
      const key=String(entry.item.blueprintId);
      if(progress.results[key])continue;
      if(Date.now()-begin>LIMIT_MS)break;
      try{
        await pause(1100);
        const result=await checkStyle(entry.item,entry.review);
        progress.results[key]=result;
      }catch(err){
        if(err instanceof SupplierRateLimit)break;
        stylesFailed++;
        for(const sample of entry.review.samples)failedIssues.push({
          title:entry.item.title,blueprintId:entry.item.blueprintId,
          variantId:sample.variantId,option:sample.option,
          fixedRetailCents:sample.proposedRetailCents,reason:"SUPPLIER_READ_FAILED"});
        console.warn("NOVÉA daily supplier cost check needs review",entry.item.blueprintId,
          err instanceof Error?err.message:"Supplier failed");
      }
    }
  }
  const {error:progressError}=await admin.storage.from(BUCKET).upload(
    PROGRESS,new Blob([JSON.stringify(progress)],{type:"application/json"}),
    {upsert:true,cacheControl:"0",contentType:"application/json"});
  if(progressError)return reply({error:"Audit progress could not be saved."},503);
  const results=Object.values(progress.results);
  const outcome={checked:results.reduce((n,r)=>n+r.checked,0),
    ok:results.reduce((n,r)=>n+r.ok,0),issues:results.flatMap(r=>r.issues)};
  const stylesChecked=results.length;
  const notChecked=Math.max(0,eligible.length-stylesChecked-stylesFailed);
  // A completed request is not a completed pricing audit. Preserve an explicit
  // count of the styles without verified, matching exact-cost price options.
  const pendingBaseline=NOV_PUBLIC_288_STYLES;
  const pendingExactStyles=pendingBaseline.filter(item=>{
    const review=reviewed[String(item.blueprintId)];
    return review?.status!=="PRICE_PROPOSAL_READY"||
      !Array.isArray(review.samples)||review.samples.length===0;
  }).map(item=>({
    title:item.title,
    status:reviewed[String(item.blueprintId)]?.status??"EXACT_PRICE_NOT_SAVED"
  }));
  const stylesMissingExactProposal=pendingExactStyles.length;
  const report={
    kind:"NOVEA_DAILY_FIXED_PRICE_CHECK",startedAt:progress.startedAt,finishedAt:new Date().toISOString(),
    pricingMode:"fixed",customerPricesChanged:0,productsRemoved:0,
    printifyOrdersCreated:0,customerPaymentsCreated:0,
    quotedProductStyles:282,quotedProductOptionsFromSummary:588,
    originalStylesWithoutOwnerPrice:69,
    hasExactSupplierSnapshot:sourceReady,
    recoveredSupplierPricing:!!recovered,
    ownerSupplierPricing:!!owner,
    stylesWithExactRecords:eligible.length,exactOptionsInSavedRecords:allSamples,
    stylesMissingExactProposal,pendingExactStyles,
    stylesChecked,stylesFailed,stylesNotChecked:notChecked,
    optionsChecked:outcome.checked,optionsOK:outcome.ok,
    optionsFlagged:outcome.issues.length,
    status:!sourceReady?"AWAITING_EXACT_SUPPLIER_RECORDS":
      stylesFailed||notChecked?"INCOMPLETE":
      stylesMissingExactProposal||outcome.issues.length?"NEEDS_PRICE_REVIEW":"OK",
    // Keep actionable supplier details PRIVATE to the owner's management page.
    issues:outcome.issues.slice(0,1000),supplierReadFailures:failedIssues.slice(0,1000)
  };
  const {error:saveError}=await admin.storage.from(BUCKET).upload(
    DESTINATION,new Blob([JSON.stringify(report)],{type:"application/json"}),{
      upsert:true,cacheControl:"0",contentType:"application/json"});
  if(saveError)return reply({error:"Daily report could not be saved.",
    runStatus:report.status},503);
  return reply({saved:true,status:report.status,checked:report.optionsChecked,
    flagged:report.optionsFlagged,stylesChecked,
    customerPricesChanged:0,productsRemoved:0});
}
