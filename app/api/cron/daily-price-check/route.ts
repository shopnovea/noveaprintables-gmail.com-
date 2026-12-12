import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {timingSafeEqual} from "node:crypto";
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
const LIMIT_MS=235000;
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
  const data=await Promise.all([
    supplier<ShopProduct>(`/v1/shops/${getPrintifyConfig().shopId}/products/${productId}.json`),
    ...groups.map(method=>supplier<Shipping>(
      `/v2/catalog/blueprints/${item.blueprintId}/print_providers/${review.providerId}/shipping/${method}.json`))
  ]);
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
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return reply({error:"Supplier review storage is unavailable."},503);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const startedAt=new Date().toISOString();
  const {data:blob,error}=await admin.storage.from(BUCKET).download(SOURCE);
  let source:Saved|null=null;
  if(!error&&blob){try{source=JSON.parse(await blob.text()) as Saved;}catch{/* record missing */}}
  // The owner's unpublished exact-cost records can have been recovered
  // server-side even before their browser supplier-audit report is synced.
  if(!source||source.kind!=="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"||
     source.checkoutApproved!==false||source.items?.length!==288){
    const recovered=await admin.storage.from(BUCKET).download(RECOVERED);
    if(!recovered.error&&recovered.data){
      try{
        const candidate=JSON.parse(await recovered.data.text()) as Saved;
        if(candidate.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"&&
           candidate.checkoutApproved===false&&
           Array.isArray(candidate.items)&&candidate.priceReviews)
          source=candidate;
      }catch{/* Keep existing unavailable source. */}
    }
  }
  const rows=source?.items??[];
  const reviewed=source?.priceReviews??{};
  const eligible=rows.flatMap(item=>{
    const q=reviewed[String(item.blueprintId)];
    return q?.status==="PRICE_PROPOSAL_READY"&&
      Array.isArray(q.samples)&&q.samples.length?
      [{item,review:q}]:[];
  });
  const allSamples=eligible.reduce((n,v)=>n+v.review.samples.length,0);
  const outcome={checked:0,ok:0,issues:[] as Issue[]};
  let stylesChecked=0,stylesFailed=0,notChecked=0;
  const sourceReady=source?.checkoutApproved===false&&(
    source.kind==="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"&&rows.length===288||
    source.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"&&rows.length>0);
  if(sourceReady){
    const begin=Date.now();
    // Bounded parallel reads avoid one supplier request per storefront view.
    let cursor=0;
    const workers=Array.from({length:Math.min(6,eligible.length)},async()=>{
      while(cursor<eligible.length){
        if(Date.now()-begin>LIMIT_MS){return;}
        const entry=eligible[cursor++];
        try{
          const result=await checkStyle(entry.item,entry.review);
          outcome.checked+=result.checked;
          outcome.ok+=result.ok;
          outcome.issues.push(...result.issues);
          stylesChecked++;
        }catch(err){
          stylesFailed++;
          for(const sample of entry.review.samples)
            outcome.issues.push({title:entry.item.title,
              blueprintId:entry.item.blueprintId,variantId:sample.variantId,
              option:sample.option,fixedRetailCents:sample.proposedRetailCents,
              reason:"SUPPLIER_READ_FAILED"});
          console.warn("NOVÉA daily supplier cost check needs review",
            entry.item.blueprintId,err instanceof Error?err.message:"Supplier failed");
        }
      }
    });
    await Promise.all(workers);
    notChecked=eligible.length-stylesChecked-stylesFailed;
  }
  // A completed request is not a completed pricing audit. Preserve an explicit
  // count of the styles without verified, matching exact-cost price options.
  const pendingBaseline=source?.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"?
    NOV_PUBLIC_288_STYLES:rows;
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
    kind:"NOVEA_DAILY_FIXED_PRICE_CHECK",startedAt,finishedAt:new Date().toISOString(),
    pricingMode:"fixed",customerPricesChanged:0,productsRemoved:0,
    printifyOrdersCreated:0,customerPaymentsCreated:0,
    quotedProductStyles:282,quotedProductOptionsFromSummary:588,
    originalStylesWithoutOwnerPrice:69,
    hasExactSupplierSnapshot:sourceReady,
    recoveredSupplierPricing:source?.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST",
    stylesWithExactRecords:eligible.length,exactOptionsInSavedRecords:allSamples,
    stylesMissingExactProposal,pendingExactStyles,
    stylesChecked,stylesFailed,stylesNotChecked:notChecked,
    optionsChecked:outcome.checked,optionsOK:outcome.ok,
    optionsFlagged:outcome.issues.length,
    status:!sourceReady?"AWAITING_EXACT_SUPPLIER_RECORDS":
      stylesFailed||notChecked?"INCOMPLETE":
      stylesMissingExactProposal||outcome.issues.length?"NEEDS_PRICE_REVIEW":"OK",
    // Keep actionable supplier details PRIVATE to the owner's management page.
    issues:outcome.issues.slice(0,1000)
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
