import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../../lib/pending-merch-price-review";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const CLEAN_FRONT_ONLY_ALLOWED=new Set([
 "Youth Jersey Long Sleeve Tee",
 "DryBlend Youth Jersey Polo",
 "Youth DryBlend T-Shirt",
 "Unisex Three-Quarter Sleeve Raglan Shirt",
]);
type Provider={id?:number;title?:string;country?:string;location?:{country?:string}};
type Blueprint={id?:number;title?:string};
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{
 shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;
type ShopProduct={
 id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id?:number;cost?:number;price?:number;is_enabled?:boolean;is_available?:boolean}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
   position?:string;decoration_method?:string;images?:Array<{id?:string}>
 }>}>;
};
type ShopList={data?:ShopProduct[];last_page?:number};
type ShippingChoice={method:"economy"|"standard";cents:number};
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers});

async function isOwner(request:Request){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 if(!url||!anon||!owner||!token)return false;
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await client.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&
   user.email?.trim().toLowerCase()===owner;
}
async function printify<T>(url:string,token:string):Promise<T>{
 if(!/^https:\/\/api\.printify\.com\/v[12]\/(catalog\/|shops\/[0-9]+\/products)/.test(url))
   throw new Error("Only approved read-only Printify endpoints may be inspected.");
 const response=await fetch(url,{method:"GET",headers:{
    Authorization:"Bearer "+token,Accept:"application/json"
  },cache:"no-store",signal:AbortSignal.timeout(12500)});
 if(!response.ok)throw new Error("Printify supplier HTTP "+response.status);
 return response.json() as Promise<T>;
}
function selectedArea(v:Variant,clothing:boolean):Area|null{
 const areas=(v.placeholders??[]).filter(p=>
   !!p.position&&/^[a-z_]+$/.test(p.position)&&
   Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
   (p.width??0)>=100&&(p.height??0)>=100&&
   p.decoration_method!=="embroidery");
 const printed=clothing?areas.filter(p=>
   ["dtg","dtf"].includes(p.decoration_method??"")&&
   /^(front|front_dtg|front_dtf|front_side_dtf|dtf_f|left_chest)$/i
      .test(p.position??"")):areas;
 return printed[0]??null;
}
/** Explain *why* a private Printify cost is not yet usable; the distinction
 * between a supplier cost and a validated single-sided print price matters.
 * These details are returned ONLY through authenticated owner endpoints.
 */
function diagnoseLayout(p:ShopProduct,id:number,area:Area){
 const groups=(p.print_areas??[]).filter(g=>g.variant_ids?.includes(id));
 if(groups.length!==1)return {
   matches:false,reason:"Printify returned "+groups.length+
    " print-area groups for this SKU; exactly one is required.",
   extraPrintedPositions:[] as string[]
 };
 const parts=groups[0].placeholders??[];
 if(!parts.length)return {matches:false,
   reason:"Supplier returned no print placeholders for this SKU.",
   extraPrintedPositions:[] as string[]};
 if(parts.some(x=>!x.position||!x.decoration_method||!Array.isArray(x.images)))
   return {matches:false,
     reason:"Supplier print position, decoration method, or images array is incomplete.",
     extraPrintedPositions:[] as string[]};
 const exact=parts.filter(x=>x.position===area.position&&
   x.decoration_method===area.decoration_method);
 if(exact.length!==1)return {matches:false,
   reason:"Expected "+area.position+" / "+area.decoration_method+
     " print area is missing or duplicated. Saved areas: "+
     parts.map(p=>p.position+"/"+p.decoration_method).slice(0,8).join(", ")+".",
   extraPrintedPositions:[] as string[]};
 if(exact[0].images?.length!==1||!exact[0].images?.[0]?.id)
   return {matches:false,
     reason:"The selected front print area does not contain exactly one identifiable sample image.",
     extraPrintedPositions:[] as string[]};
 const extra=parts.filter(x=>x!==exact[0]&&(x.images?.length??0)>0);
 const extraPrintedPositions=extra.map(x=>
   x.position+"/"+x.decoration_method+" ("+(x.images?.length??0)+" image)");
 if(extra.length)return {matches:false,
   reason:"Supplier added another PRINTED artwork position: "+
     extraPrintedPositions.join(", ")+
     ". Manufacturing cost for front only cannot yet be approved.",
   extraPrintedPositions};
 return {matches:true,reason:"One matching front print area; other locations are unprinted.",
   extraPrintedPositions:[] as string[]};
}
function layoutMatches(p:ShopProduct,id:number,area:Area){
 return diagnoseLayout(p,id,area).matches;
}
function seasonalSurchargeCents(){
 // Printify's published US-order holiday surcharge: Oct 15, 2026–Jan 17, 2027.
 // This is a conservative separate pricing buffer, not a quoted V2 SKU rate.
 const now=Date.now();
 return now>=Date.UTC(2026,9,15)&&now<Date.UTC(2027,0,18)?40:0;
}
/** Future product proposals: aim for $8 contribution after U.S. basic
 * shipping, actual supplier manufacturing cost, estimated card processing
 * and the seasonal reserve. Ads, refunds and operating expenses are extra.
 * This private quote never adjusts existing approved customer prices.
 */
const FUTURE_PRODUCT_TARGET_CONTRIBUTION_CENTS=800;
function minimumRetail(cost:number,shipping:number,surcharge:number){
 for(let dollars=1;dollars<=200;dollars++){
   const retail=dollars*100-1;
   const processingFee=Math.ceil(retail*.029)+30;
   const contribution=retail-cost-shipping-surcharge-processingFee;
   if(contribution>=FUTURE_PRODUCT_TARGET_CONTRIBUTION_CENTS)return {retailCents:retail,
     estimatedCardFeeCents:processingFee,contributionCents:contribution};
 }
 return null;
}
async function shopInventory(shopId:string,token:string){
 const all:ShopProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const data=await printify<ShopList>("https://api.printify.com/v1/shops/"+
     shopId+"/products.json?page="+page+"&limit=50",token);
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page)||
      data.last_page!<1)throw new Error("Incomplete shop inventory.");
   all.push(...data.data);
   if(page>=data.last_page!)return all;
 }
 throw new Error("Shop inventory is over the safe review limit.");
}
async function exactShopCost(inventory:ShopProduct[],token:string,shopId:string,
 blueprintId:number,providerId:number,variantId:number,area:Area){
 const summaries=inventory.filter(p=>p.blueprint_id===blueprintId&&
   p.print_provider_id===providerId&&
   p.variants?.some(v=>v.id===variantId&&v.is_enabled===true&&
     v.is_available!==false));
 if(!summaries.length)return {cost:null,unapprovedCostCents:null,
   reason:"No cost-bearing shop product for this exact supplier/option."};
 if(summaries.length>8)return {cost:null,unapprovedCostCents:null,
   reason:"Too many conflicting shop records; manual supplier review required."};
 const costs=new Set<number>();
 const seenCosts=new Set<number>();
 const reasons=new Set<string>();
 for(const p of summaries){
   if(!p.id||!/^[A-Za-z0-9_-]+$/.test(p.id))
     return {cost:null,unapprovedCostCents:null,
       reason:"Supplier shop product identity invalid."};
   const full=await printify<ShopProduct>("https://api.printify.com/v1/shops/"+
     shopId+"/products/"+p.id+".json",token);
   if(full.blueprint_id!==blueprintId||full.print_provider_id!==providerId){
     reasons.add("Shop record supplier/blueprint no longer matches.");
     continue;
   }
   const v=full.variants?.find(x=>x.id===variantId&&
     x.is_enabled===true&&x.is_available!==false);
   if(!v||!Number.isSafeInteger(v.cost)||(v.cost??0)<=0){
     reasons.add("Exact shop variant has no enabled positive manufacturing cost.");
     continue;
   }
   seenCosts.add(v.cost!);
   const layout=diagnoseLayout(full,variantId,area);
   if(!layout.matches){
     reasons.add(layout.reason);
     continue;
   }
   costs.add(v.cost!);
 }
 if(costs.size!==1)return {
   cost:null,
   // An observed amount is diagnostic ONLY and MUST NOT approve checkout.
   unapprovedCostCents:seenCosts.size===1?[...seenCosts][0]:null,
   reason:costs.size>1?"Conflicting actual print costs between matching shop records.":
     [...reasons].slice(0,3).join(" ")||
       "Exact cost and print placement could not be verified."
 };
 return {cost:[...costs][0],unapprovedCostCents:null,
   reason:"Exact cost-bearing shop record and single-sided print placement matched."};
}
async function rateForVariant(token:string,base:string,methods:Set<string>,id:number,
 cache?:Map<string,Promise<Rates>>){
 for(const method of ["economy","standard"] as const){
   if(!methods.has(method))continue;
   try{
     const url="https://api.printify.com/v2"+base+"/shipping/"+method+".json";
     let pendingRates=cache?.get(url);
     if(!pendingRates){
       pendingRates=printify<Rates>(url,token);
       cache?.set(url,pendingRates);
     }
     const rates=await pendingRates;
     const available=(rates.data??[]).flatMap(row=>{
       const a=row.attributes,s=a?.shippingCost?.firstItem;
       return a?.shippingType===method&&a?.variantId===id&&
         a?.country?.code==="US"&&s?.currency==="USD"&&
         Number.isSafeInteger(s.amount)&&(s.amount??-1)>=0?
         [s.amount!]:[];
     });
     if(available.length)return {method,cents:Math.max(...available)} as ShippingChoice;
   }catch{/* Exact U.S. shipping required, never guess. */}
 }
 return null;
}
async function supplierReview(item:(typeof PENDING_MERCH_PRICE_REVIEW)[number],
 providerId:number,token:string,inventory:ShopProduct[],shopId:string){
 const provider=await printify<Provider>(
   "https://api.printify.com/v1/catalog/print_providers/"+providerId+".json",token);
 if(provider.id!==providerId||
   (provider.location?.country??provider.country)!=="US")
   return {providerId,providerName:provider.title??"Unknown",status:"HOLD_NOT_FIXED_US_PROVIDER"};
 const base="/catalog/blueprints/"+item.blueprintId+
   "/print_providers/"+providerId;
 const [variantsData,methodsData]=await Promise.all([
   printify<Variants>("https://api.printify.com/v1"+base+"/variants.json",token),
   printify<Methods>("https://api.printify.com/v2"+base+"/shipping.json",token)
 ]);
 const clothing=["Baby & Kids","Clothing"].includes(item.category);
 // Customer-approved apron colors only: white kitchen; seven full-length;
 // five waist colors (exclude the out-of-stock white waist apron).
 // Never sample four and silently miss the remaining apron options.
 const apronAllowedVariants:Record<string,readonly number[]>={
   "Kitchen Apron":[397068],
   "Full-Length Apron":[250676,250677,250678,250679,250680,250681,250682],
   "Waist Apron with Pockets":[316169,316171,316173,316174,316175],
 };
 const allowedApronIds=apronAllowedVariants[item.title];
 const variants=Array.isArray(variantsData)?variantsData:(variantsData.variants??[]);
 const printable=variants.filter(v=>Number.isSafeInteger(v.id)&&v.is_available!==false&&
   (!allowedApronIds||allowedApronIds.includes(v.id!))&&
   selectedArea(v,clothing)!==null);
 const prioritized=printable.sort((a,b)=>{
   const score=(v:Variant)=>{
     const s=(v.title??"").toLowerCase();
     return (v.id===item.preferredVariantId?100:0)+
       (/black|white/.test(s)?10:0)+
       (/(?:^|\s|\/)s(?:$|\s|\/)/i.test(s)?5:0);
   };
   return score(b)-score(a)||(a.id??0)-(b.id??0);
 }).slice(0,allowedApronIds?.length??4);
 if(!prioritized.length)return {providerId,providerName:provider.title??"Supplier",
   status:"HOLD_NO_PRINTABLE_VARIANT"};
 const methods=new Set((methodsData.data??[]).map(row=>row.attributes?.name).filter(
   (v):v is string=>typeof v==="string"));
 const shippingCache=new Map<string,Promise<Rates>>();
 const results=[];
 for(const v of prioritized){
   const shipping=await rateForVariant(token,base,methods,v.id!,shippingCache);
   if(!shipping)continue;
   const area=selectedArea(v,clothing)!;
   const exact=await exactShopCost(inventory,token,shopId,
     item.blueprintId,providerId,v.id!,area);
   const surcharge=seasonalSurchargeCents();
   const proposed=exact.cost!==null?
     minimumRetail(exact.cost,shipping.cents,surcharge):null;
   results.push({
     variantId:v.id!,option:v.title??"Supplier option",
     printPosition:area.position,decorationMethod:area.decoration_method??null,
     printWidth:area.width,printHeight:area.height,
     shippingMethod:shipping.method,usShippingCents:shipping.cents,
     seasonalShippingAllowanceCents:surcharge,
     exactShopManufacturingCostCents:exact.cost,
     observedCostNotApprovedCents:exact.unapprovedCostCents,
     proposedRetailCents:proposed?.retailCents??null,
     modeledContributionCents:proposed?.contributionCents??null,
     estimatedCardFeeCents:proposed?.estimatedCardFeeCents??null,
     status:proposed?"EXACT_COST_FOUND_PRICE_PROPOSAL_ONLY":"HOLD_EXACT_SHOP_COST_MISSING",
     reason:exact.reason,
   });
 }
 return {providerId,providerName:provider.title??"Supplier",country:"US",
   status:results.length?"SUPPLIER_WITH_US_SHIPPING":"HOLD_NO_EXACT_US_SHIPPING",
   options:results};
}
/**
 * Fast, read-only candidate inspection for a new front-only quote.
 * Does NOT treat any contaminated old shop costs as an exact quotation.
 * Verifies actual provider country, catalog variant/print method and
 * worst-case U.S. shipping for the selected sample size/color options.
 */
async function frontOnlyProviderCandidate(
 item:(typeof PENDING_MERCH_PRICE_REVIEW)[number],
 providerId:number,token:string
){
 const provider=await printify<Provider>(
   "https://api.printify.com/v1/catalog/print_providers/"+providerId+".json",token);
 if(provider.id!==providerId||
   (provider.location?.country??provider.country)!=="US")
   return {providerId,providerName:provider.title??"Supplier",
     status:"HOLD_NOT_FIXED_US_PROVIDER"};
 const base="/catalog/blueprints/"+item.blueprintId+
   "/print_providers/"+providerId;
 const [raw,methodsRaw]=await Promise.all([
   printify<Variants>("https://api.printify.com/v1"+base+"/variants.json",token),
   printify<Methods>("https://api.printify.com/v2"+base+"/shipping.json",token)
 ]);
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const printable=variants.filter(v=>Number.isSafeInteger(v.id)&&
   v.is_available!==false&&selectedArea(v,true)!==null);
 // Front-only cost recovery must never use a variant whose catalog
 // exposes a neck/label print surface: the provider repeatedly adds
 // neck/dtf artwork to otherwise front-only hidden cost records.
 // This strict filter affects ONLY these four private quote reviews,
 // not existing products, providers, or any checkout.
 const frontOnly=printable.filter(v=>!(v.placeholders??[]).some(p=>
   /neck|label/i.test(p.position??"")));
 frontOnly.sort((a,b)=>{
   const rank=(v:Variant)=>{
     const title=(v.title??"").toLowerCase();
     return (v.id===item.preferredVariantId?100:0)+
       (/black|white/.test(title)?10:0)+
       (/(?:^|\s|\/)s(?:$|\s|\/)/i.test(title)?5:0);
   };
   return rank(b)-rank(a)||(a.id??0)-(b.id??0);
 });
 const methods=new Set((methodsRaw.data??[]).map(x=>x.attributes?.name)
   .filter((m):m is string=>typeof m==="string"));
 const options=[];
 for(const v of frontOnly.slice(0,12)){
   if(options.length>=4)break;
   const shipping=await rateForVariant(token,base,methods,v.id!);
   if(!shipping)continue;
   const area=selectedArea(v,true)!;
   options.push({
     variantId:v.id!,option:v.title??"Supplier option",
     printPosition:area.position!,decorationMethod:area.decoration_method??null,
     printWidth:area.width!,printHeight:area.height!,
     supportsBlankNeck:(v.placeholders??[]).some(p=>
       p.position==="neck"&&p.decoration_method==="dtf"),
     shippingMethod:shipping.method,usShippingCents:shipping.cents,
     exactShopManufacturingCostCents:null,
     observedCostNotApprovedCents:null,
     proposedRetailCents:null,modeledContributionCents:null,
     estimatedCardFeeCents:null,
     status:"FRONT_ONLY_SHOP_QUOTE_NOT_YET_VERIFIED",
     reason:"Verified front print and U.S. shipping. "+
       "A fresh private shop record is needed for exact manufacturing cost."
   });
 }
 return {
   providerId,providerName:provider.title??"Supplier",country:"US",
   status:options.length?"SUPPLIER_WITH_US_SHIPPING":
     printable.length&&frontOnly.length===0?
       "HOLD_NECK_PRINT_CAPABLE_SUPPLIER":
       "HOLD_NO_FRONT_PRINT_OR_US_SHIPPING",
   reason:options.length?"Front-printable variants with NO neck label capability and verified US shipping.":
     printable.length&&frontOnly.length===0?
       "All available front-print options expose neck/label printing. "+
       "This provider has repeatedly added neck artwork to private quotes; "+
       "do not retry it for a front-only manufacturing cost.":
       "No independently verified US shipping and neck-free front-print combination.",
   frontPrintVariants:printable.length,
   excludedNeckCapableVariants:printable.length-frontOnly.length,
   options
 };
}
export async function GET(request:Request){
 if(!(await isOwner(request)))return json({error:"Verified NOVÉA owner sign-in required."},403);
 const raw=new URL(request.url).searchParams.get("index")??"";
 if(!/^(0|[1-9][0-9]?)$/.test(raw))return json({error:"Select a valid review index."},400);
 const index=Number(raw),item=PENDING_MERCH_PRICE_REVIEW[index];
 if(!item)return json({error:"Unknown supplier review style."},404);
 const alternateResearch=CLEAN_FRONT_ONLY_ALLOWED.has(item.title)&&
   new URL(request.url).searchParams.get("frontOnly")==="1";
 try{
   const {token,shopId}=getPrintifyConfig();
   const [blueprint,providers,inventory]=await Promise.all([
     printify<Blueprint>("https://api.printify.com/v1/catalog/blueprints/"+
       item.blueprintId+".json",token),
     printify<Provider[]>("https://api.printify.com/v1/catalog/blueprints/"+
       item.blueprintId+"/print_providers.json",token),
     alternateResearch?Promise.resolve([] as ShopProduct[]):
       shopInventory(String(shopId),token),
   ]);
   if(blueprint.id!==item.blueprintId||!Array.isArray(providers))
     return json({error:"Supplier blueprint or provider list changed."},409);
   const providersAllowed=providers.filter(p=>p.id!==99&&Number.isSafeInteger(p.id));
   const preferred=item.preferredProviderId?
     providersAllowed.filter(p=>p.id===item.preferredProviderId):[];
   // Inspect the existing fixed provider first and up to THREE other
   // suppliers, but prioritize other providers whose official catalog
   // metadata explicitly identifies a US location. Do not waste the limited
   // alternative-provider slots on suppliers already marked as foreign.
   const alternatives=providersAllowed
     .filter(p=>p.id!==item.preferredProviderId)
     .sort((a,b)=>{
       const score=(p:Provider)=>{
         const country=p.location?.country??p.country;
         return country==="US"?0:!country?1:2;
       };
       return score(a)-score(b);
     });
   const selected=alternateResearch?
     [...preferred,...alternatives].slice(0,4):
     item.preferredProviderId?preferred:providersAllowed.slice(0,5);
   if(!selected.length)return json({readOnly:true,ownerOnly:true,index,...item,
     status:"HOLD_NO_FIXED_SUPPLIER",proposals:[],checkoutActivated:false});
   const checked=await Promise.allSettled(selected.map(p=>
     alternateResearch?frontOnlyProviderCandidate(item,p.id!,token):
       supplierReview(item,p.id!,token,inventory,String(shopId))));
   const providersReviewed=checked.map((r,i)=>r.status==="fulfilled"?r.value:
     {providerId:selected[i]?.id,status:"HOLD_SUPPLIER_REVIEW_FAILED",
       reason:r.reason instanceof Error?r.reason.message.slice(0,120):"Supplier unavailable"});
   const quotes=providersReviewed.flatMap((row)=>("options" in row&&
     Array.isArray(row.options))?row.options:[]);
   const prices=quotes.filter(q=>q.proposedRetailCents!==null);
   const proposals=prices.sort((a,b)=>a.proposedRetailCents!-b.proposedRetailCents!);
   const status=proposals.length?"PRICE_PROPOSAL_READY_NOT_APPROVED":
     quotes.length?"HOLD_EXACT_SHOP_MANUFACTURING_COST_MISSING":
       "HOLD_SUPPLIER_OR_US_SHIPPING";
   return json({readOnly:true,ownerOnly:true,index,...item,status,
     alternateProviderResearch:alternateResearch,
     printifyCatalogTitle:blueprint.title??null,providersReviewed,
     recommendedProposal:proposals[0]??null,
     customerRetailApproved:false,checkoutActivated:false,ordersCreated:false,
     paymentCreated:false,manufacturingEnabled:false,
     pricingMethod:"Lowest $X.99 retail with exact shop-manufacturing cost, highest U.S. basic shipping zone, 40-cent seasonal allowance if applicable, illustrative 2.9% + $0.30 fee, and at least $8 contribution.",
     note:"A U.S.-addressed supplier is not proof of a U.S. factory. Quoted proposal is not a sale approval; active seller listing, validated artwork and fresh provider checks are still required. No cost is inferred from public starting prices.",
   });
 }catch(error){
   return json({readOnly:true,ownerOnly:true,index,...item,
     status:"HOLD_AUDIT_UNAVAILABLE",
     error:error instanceof Error?error.message.slice(0,160):"Supplier research unavailable.",
     checkoutActivated:false,ordersCreated:false},503);
 }
}


// Owner-explicit, unpublished cost preparation for the SIX remaining printed
// apparel styles. This is NOT an activation endpoint and is never invoked from
// public product pages or a GET audit.
const APPAREL_COST_ALLOWED=new Set([
 "Youth Jersey Long Sleeve Tee",
 "DryBlend Youth Jersey Polo",
 "Youth DryBlend T-Shirt",
 "Unisex Three-Quarter Sleeve Raglan Shirt",
 "Women's Core Cotton Tank Top",
 "Women's Perfect Tri Long Sleeve Hoodie",
]);
const COST_PREFIX="NOVÉA INTERNAL PENDING COST DO NOT PRINT — ";
const FRESH_FRONT_PREFIX="NOVÉA INTERNAL FRESH FRONT ONLY DO NOT PRINT — ";
const COST_RECORD_PRICE_CENTS=19999;
type CostCandidate={
 variantId:number;option:string;printPosition:string;
 decorationMethod:string|null;printWidth:number;printHeight:number;
 shippingMethod:"economy"|"standard";usShippingCents:number;
 supportsBlankNeck?:boolean;
};

async function safeCostArtwork(token:string):Promise<string>{
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const response=await fetch(
     "https://api.printify.com/v1/uploads.json?page="+page+"&limit=50",{
       method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
       cache:"no-store",signal:AbortSignal.timeout(12500),
     });
   if(!response.ok)throw new Error("Existing private artwork inventory unavailable.");
   const data=await response.json() as {
     data?:Array<{id?:string;file_name?:string;mime_type?:string;width?:number;height?:number}>;
     last_page?:number
   };
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))
     throw new Error("Incomplete private artwork inventory.");
   const image=data.data.find(p=>p.file_name===TEMPLATE_IMAGE_NAME&&
     p.mime_type==="image/png"&&p.width===1536&&p.height===1536&&
     typeof p.id==="string"&&p.id.length>8);
   if(image?.id)return image.id;
   if(page>=data.last_page!)break;
 }
 const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
   method:"POST",headers:{Authorization:"Bearer "+token,
     "Content-Type":"application/json",Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(25000),
   body:JSON.stringify({
     file_name:TEMPLATE_IMAGE_NAME,
     contents:internalTemplateImageBase64()
   })
 });
 if(!response.ok)throw new Error("Supplier declined the private DO NOT PRINT image.");
 const result=await response.json() as {
  id?:string;file_name?:string;mime_type?:string;width?:number;height?:number
 };
 if(!result.id||result.file_name!==TEMPLATE_IMAGE_NAME||
   result.mime_type!=="image/png"||
   result.width!==1536||result.height!==1536)
   throw new Error("Private placeholder cannot be verified.");
 return result.id;
}
function costPrintAreas(options:CostCandidate[],imageId:string){
 const grouped=new Map<string,{area:CostCandidate;ids:number[]}>();
 for(const v of options){
   if(!v.decorationMethod||!["dtg","dtf"].includes(v.decorationMethod)||
      !/^[a-z_]+$/.test(v.printPosition)||
      v.printWidth<100||v.printHeight<100)
     throw new Error("Only a verified front printed garment can be cost-reviewed.");
   const key=v.printPosition+"|"+v.decorationMethod+"|"+
     v.printWidth+"x"+v.printHeight;
   const group=grouped.get(key);
   if(group)group.ids.push(v.variantId);
   else grouped.set(key,{area:v,ids:[v.variantId]});
 }
 return [...grouped.values()].map(({area,ids})=>({
   variant_ids:ids,
   placeholders:[{
     position:area.printPosition,decoration_method:area.decorationMethod!,
     images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}]
   }]
 }));
}
/**
 * Printify's product update endpoint can reject a supplied placeholder
 * whose images array is empty (HTTP 400 "field is required"). Therefore
 * send ONLY the exact verified front artwork placeholder, never a blank
 * neck placeholder or a transparent dummy image.
 *
 * Printify may still auto-add artwork when saving. Approval is decided
 * exclusively by reading the SAVED hidden template back and requiring
 * diagnoseLayout() to find one printed front and NO printed neck/other
 * positions. The original neck-print records are never modified.
 */
function explicitFrontOnlyAreas(choices:CostCandidate[],imageId:string){
 return choices.map(c=>{
   if(!Number.isSafeInteger(c.variantId)||!c.decorationMethod||
      !["dtg","dtf"].includes(c.decorationMethod)||
      !/^[a-z_]+$/.test(c.printPosition)||
      !/^[A-Za-z0-9_-]{8,}$/.test(imageId))
     throw Error("Cannot build unverified private front-only print layout.");
   return {
     variant_ids:[c.variantId],
     placeholders:[{
       position:c.printPosition,decoration_method:c.decorationMethod,
       images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}]
     }]
   };
 });
}

async function directPrintifyPost(url:string,token:string,body:object){
 const response=await fetch(url,{
   method:"POST",headers:{Authorization:"Bearer "+token,
     "Content-Type":"application/json",Accept:"application/json",
     "User-Agent":"NOVEA-Owner-Private-Cost-Only"},
   cache:"no-store",signal:AbortSignal.timeout(26000),
   body:JSON.stringify(body)
 });
 if(!response.ok)throw new Error(
   "Printify declined unpublished supplier cost record (HTTP "+response.status+").");
 return response.json() as Promise<ShopProduct>;
}
/**
 * A corrective action ONLY for the private DO NOT PRINT product created by
 * NOVÉA's supplier-cost workflow. Printify sometimes auto-populates a neck
 * artwork location on an otherwise front-only garment, changing the actual
 * production price. Do not treat that extra printing as "free". No changes are
 * attempted unless every target SKU's front already carries NOVÉA's own red-X
 * cost-review image and the ONLY extra printed location is neck / dtf.
 */
async function repairPrivateNeckArtwork(input:{
 full:ShopProduct; name:string;token:string;shopId:string;imageId:string;
 choices:CostCandidate[];
}):Promise<{product:ShopProduct;corrected:boolean;note:string}>{
 const {full,name,token,shopId,imageId,choices}=input;
 if(!full.id||full.visible!==false||full.title!==name||
   !name.startsWith(COST_PREFIX)||!Array.isArray(full.print_areas)||
   !Array.isArray(full.variants))
   throw Error("Not a verified NOVÉA private cost-only supplier record.");
 const ids=new Set(choices.map(v=>v.variantId));
 const active=new Set(full.variants.filter(v=>v.is_enabled===true).map(v=>v.id));
 if(ids.size!==choices.length||ids.size!==active.size||
   [...ids].some(id=>!active.has(id)))
   throw Error("Private supplier record variants changed; no print correction allowed.");
 // Printify may return a group containing both the four enabled SKUs
 // and other DISABLED options from the same fixed supplier catalog. They are
 // not extra products for sale. Reject unknown supplier IDs or enabled extras,
 // but do not mistake ordinary disabled catalog variants for a safety failure.
 const catalogResult=await printify<Variants>(
   "https://api.printify.com/v1/catalog/blueprints/"+
   full.blueprint_id+"/print_providers/"+full.print_provider_id+
   "/variants.json",token);
 const catalogVariants=Array.isArray(catalogResult)?catalogResult:
   (catalogResult.variants??[]);
 if(!Array.isArray(catalogVariants)||!catalogVariants.length)
   throw Error("Fixed supplier variant catalog could not be verified.");
 const known=new Set(catalogVariants.map(v=>v.id).filter((id):id is number=>
   Number.isSafeInteger(id)&&id>0));
 if([...ids].some(id=>!known.has(id)))
   throw Error("Selected product option is no longer in the fixed supplier catalog.");
 const variantGroups=full.print_areas;
 if(!variantGroups.length||variantGroups.length>100)
   throw Error("Private print layout contains an unexpected number of groups.");
 let disabledCatalogIds=0;
 for(const group of variantGroups){
   if(!Array.isArray(group.variant_ids)||!group.variant_ids.length||
     !Array.isArray(group.placeholders))
     throw Error("Private supplier print area groups are incomplete.");
   const groupIds=group.variant_ids;
   if(groupIds.length>known.size||
     new Set(groupIds).size!==groupIds.length||
     groupIds.some(id=>!Number.isSafeInteger(id)||!known.has(id)))
     throw Error("Private print group references invalid or foreign supplier SKUs.");
   for(const id of groupIds){
     if(ids.has(id))continue;
     const saved=full.variants.find(v=>v.id===id);
     if(saved?.is_enabled===true)
       throw Error("Private print group includes another ENABLED SKU. Hold for review.");
     // A missing shop-variant entry is not an enabled product. Its catalog
     // membership still has to be checked above, and the update below will
     // include only the owner's four selected print-area IDs.
     disabledCatalogIds++;
   }
 }
 let needsCorrection=false;
 for(const choice of choices){
   const groups=full.print_areas.filter(p=>p.variant_ids?.includes(choice.variantId));
   if(groups.length!==1)throw Error("SKU has an ambiguous print-area grouping.");
   const placeholders=groups[0].placeholders??[];
   const front=placeholders.filter(p=>
     p.position===choice.printPosition&&p.decoration_method===choice.decorationMethod);
   if(front.length!==1||front[0].images?.length!==1||
      front[0].images[0]?.id!==imageId)
      throw Error("Private print sample artwork or method no longer matches.");
   for(const area of placeholders){
     if(area===front[0])continue;
     const images=area.images;
     if(!Array.isArray(images))
       throw Error("Supplier print location is missing its images array.");
     if(images.length>0){
       if(area.position!=="neck"||area.decoration_method!=="dtf"||
         images.length!==1||!images[0]?.id)
         throw Error("Non-neck extra artwork needs manual supplier review.");
       needsCorrection=true;
     }
   }
 }
 if(!needsCorrection)return {product:full,corrected:false,
   note:"No extra neck artwork is present. Other cost holds need supplier review."};
 // Reconstruct ONLY the four verified enabled, front-print options.
 // Do not forward Printify's all-catalog variant groups or its extra neck
 // placeholder. On PUT Printify can reject placeholders with images:[] and
 // may repopulate neck artwork; in either case re-GET and fail closed until
 // the actual front-only layout and fresh manufacturing cost are validated.
 const fixedAreas=costPrintAreas(choices,imageId);
 const response=await fetch("https://api.printify.com/v1/shops/"+shopId+
   "/products/"+encodeURIComponent(full.id)+".json",{
   method:"PUT",headers:{
     Authorization:"Bearer "+token,Accept:"application/json",
     "Content-Type":"application/json",
     "User-Agent":"NOVEA-Owner-Private-Neck-Only-Repair"
   },
   body:JSON.stringify({print_areas:fixedAreas}),
   cache:"no-store",signal:AbortSignal.timeout(26000)
 });
 if(!response.ok){
   // Earlier Baby & Kids correction failed on Printify validation. Show
   // the owner its precise field error, never a generic HTTP-only HOLD.
   let detail="No validation detail returned.";
   try{
     const parsed=await response.json() as {
       message?:unknown;error?:unknown;errors?:unknown
     };
     const errs=parsed.errors;
     const parts=errs&&typeof errs==="object"&&!Array.isArray(errs)
       ?Object.entries(errs).slice(0,3).map(([field,value])=>{
         const phrase=typeof value==="string"?value:
           Array.isArray(value)?value.filter(x=>typeof x==="string").join(", "):
           "Invalid print configuration.";
         return field+": "+phrase;
       }):[];
     detail=(parts.join("; ")||
       (typeof parsed.message==="string"?parsed.message:"")||
       (typeof parsed.error==="string"?parsed.error:"")||
       detail).replace(/[\r\n]+/g," ").slice(0,230);
   }catch{/* Suppress raw supplier response data. */}
   throw Error("Printify rejected the private front-only layout (HTTP "+
     response.status+"): "+detail+
     ". Store prices, checkout and orders remain unchanged.");
 }
 const updated=await printify<ShopProduct>(
   "https://api.printify.com/v1/shops/"+shopId+
   "/products/"+encodeURIComponent(full.id)+".json",token);
 if(updated.id!==full.id||updated.title!==name||updated.visible!==false||
   updated.blueprint_id!==full.blueprint_id||
   updated.print_provider_id!==full.print_provider_id)
   throw Error("Corrected internal supplier record identity changed.");
 const unresolved=choices.map(c=>({
   assessment:diagnoseLayout(updated,c.variantId,{
     position:c.printPosition,decoration_method:c.decorationMethod??undefined,
     width:c.printWidth,height:c.printHeight
   })
 })).filter(r=>!r.assessment.matches);
 if(unresolved.length)throw Error(
   "Printify accepted the private update, but its fresh product record still "+
   "contains unexpected printing for "+unresolved.length+"/"+choices.length+
   " selected variants: "+
   [...new Set(unresolved.map(r=>r.assessment.reason))]
     .slice(0,2).join("; ").slice(0,220)+
   ". Exact front-only costs remain on HOLD.");
 return {product:updated,corrected:true,
   note:"Private sample artwork is now front-only for "+
     choices.length+" enabled SKU(s). "+disabledCatalogIds+
     " references to disabled supplier variants were safely excluded "+
     "from the refreshed private print layout. "+
     "Current Printify manufacturing costs still require review."};
}

/**
 * Printify PUT validation requires the print_areas to cover ALL variants
 * belonging to the saved product, including disabled colors/sizes. A
 * four-variant-only PUT is rejected when Printify has expanded variants.
 *
 * Build the complete request from this exact unpublished shop product and
 * its current fixed-provider catalog. Never reuse the original neck-print
 * product, copy another product price, or add neck artwork. Preserve each
 * saved variant's enabled status and private placeholder price verbatim.
 * Return no writable request at all if any source is ambiguous.
 */
async function completeFreshFrontOnlyUpdate(input:{
 full:ShopProduct;choices:CostCandidate[];imageId:string;token:string;
}){
 const {full,choices,imageId,token}=input;
 if(full.visible!==false||!full.title?.startsWith(FRESH_FRONT_PREFIX)||
   !Number.isSafeInteger(full.blueprint_id)||
   !Number.isSafeInteger(full.print_provider_id)||
   !Array.isArray(full.variants)||!full.variants.length||
   full.variants.length>1800||
   !Array.isArray(full.print_areas)||!full.print_areas.length)
   throw Error("Fresh private product is incomplete; no update allowed.");
 const all=full.variants;
 const ids=new Set<number>();
 const selected=new Set(choices.map(x=>x.variantId));
 if(selected.size!==choices.length||!selected.size)
   throw Error("Owner-selected private variants are ambiguous.");
 for(const v of all){
   if(!Number.isSafeInteger(v.id)||v.id!<=0||ids.has(v.id!)||
     !Number.isSafeInteger(v.price)||v.price!<=0||
     typeof v.is_enabled!=="boolean")
     throw Error("Private product has an invalid or duplicated saved variant.");
   ids.add(v.id!);
   if(v.is_enabled!==selected.has(v.id!))
     throw Error("A private variant's enabled status changed unexpectedly.");
 }
 if([...selected].some(id=>!ids.has(id)))
   throw Error("A selected front-only SKU disappeared from private product.");
 // Include OUT-OF-STOCK disabled supplier variants: Printify's default
 // catalog lookup hides them, but its saved product / PUT still requires
 // every existing variant ID to be covered by exactly one print area.
 // This does not enable, sell, or quote an unavailable product option.
 const base="/v1/catalog/blueprints/"+full.blueprint_id+
   "/print_providers/"+full.print_provider_id+
   "/variants.json?show-out-of-stock=1";
 const raw=await printify<Variants>("https://api.printify.com"+base,token);
 const catalog=Array.isArray(raw)?raw:raw.variants??[];
 if(!Array.isArray(catalog)||!catalog.length)
   throw Error("The fixed supplier variant catalog is unavailable.");
 const lookup=new Map<number,Variant>();
 for(const v of catalog){
   if(Number.isSafeInteger(v.id)&&v.id!>0){
     if(lookup.has(v.id!))throw Error("Supplier catalog contains repeated SKU IDs.");
     lookup.set(v.id!,v);
   }
 }
 const groups=new Map<string,{variant_ids:number[];
   placeholders:Array<{position:string;decoration_method:string;
    images:Array<{id:string;x:number;y:number;scale:number;angle:number}>}>}>();
 for(const v of all){
   const cat=lookup.get(v.id!);
   const front=cat&&selectedArea(cat,true);
   const expected=choices.find(x=>x.variantId===v.id);
   if(!cat||!front||!front.position||!front.decoration_method||
     !Number.isSafeInteger(front.width)||!Number.isSafeInteger(front.height)||
     !["dtg","dtf"].includes(front.decoration_method))
     throw Error("A saved supplier size lacks a validated FRONT print area.");
   if(expected&&(expected.printPosition!==front.position||
     expected.decorationMethod!==front.decoration_method||
     expected.printWidth!==front.width||
     expected.printHeight!==front.height))
     throw Error("A selected SKU's front print dimensions changed.");
   const key=front.position+"|"+front.decoration_method+"|"+
     front.width+"x"+front.height;
   let group=groups.get(key);
   if(!group){
     group={variant_ids:[],placeholders:[{
       position:front.position,decoration_method:front.decoration_method,
       images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}]
     }]};
     groups.set(key,group);
   }
   group.variant_ids.push(v.id!);
 }
 const print_areas=[...groups.values()];
 if(!print_areas.length||
   print_areas.flatMap(x=>x.variant_ids).length!==all.length||
   !print_areas.every(x=>x.placeholders.length===1&&
     x.placeholders[0].images.length===1&&
     x.variant_ids.every(id=>ids.has(id)))||
   new Set(print_areas.flatMap(x=>x.variant_ids)).size!==all.length)
   throw Error("Private front-only layout lacks complete variant coverage.");
 return {
   // Include all saved variant IDs and their unchanged private prices.
   // Printify can reject a partial update if only four IDs are supplied.
   variants:all.map(v=>({
     id:v.id!,price:v.price!,is_enabled:v.is_enabled!
   })),
   print_areas
 };
}

/**
 * New, isolated, hidden front-only shop-cost evidence. The old supplier
 * records (including their extra neck printing) are NEVER edited here.
 * One record per (garment, fixed U.S. provider); no publishing or orders.
 */
async function prepareFreshFrontOnly(input:{
 item:(typeof PENDING_MERCH_PRICE_REVIEW)[number];
 providerId:number;token:string;shopId:string;
}){
 const {item,providerId,token,shopId}=input;
 if(!CLEAN_FRONT_ONLY_ALLOWED.has(item.title))
   throw Error("Clean-front-only recovery is restricted to four held styles.");
 const [inventory,review]=await Promise.all([
   shopInventory(shopId,token),
   frontOnlyProviderCandidate(item,providerId,token)
 ]);
 if(!("options" in review)||!Array.isArray(review.options)||
    review.status!=="SUPPLIER_WITH_US_SHIPPING")
   throw Error("No independently verified U.S.-address provider, exact front print and U.S. shipping.");
 const choices=review.options.slice(0,4) as CostCandidate[];
 if(!choices.length||choices.some(v=>!Number.isSafeInteger(v.variantId)||
    !v.decorationMethod||!["dtg","dtf"].includes(v.decorationMethod)))
   throw Error("No verified front DTG/DTF options for the fixed supplier.");
 const name=FRESH_FRONT_PREFIX+item.title+" — "+item.blueprintId+"-"+providerId;
 const existing=inventory.filter(p=>p.title===name);
 if(existing.length>1)throw Error("Duplicate fresh front-only supplier records; no edits allowed.");
 let target=existing[0],created=false;
 if(target){
   const enabled=new Set((target.variants??[])
     .filter(v=>v.is_enabled===true).map(v=>v.id));
   if(!target.id||target.visible!==false||
     target.blueprint_id!==item.blueprintId||
     target.print_provider_id!==providerId||
     enabled.size!==choices.length||
     choices.some(c=>!enabled.has(c.variantId)))
     throw Error("Existing fresh supplier record changed; no modifications allowed.");
 }else{
   const imageId=await safeCostArtwork(token);
   const body={
     title:name,visible:false,
     description:"NOVÉA INTERNAL FRESH FRONT-ONLY SUPPLIER COST AUDIT. "+
       "DO NOT PRINT, DO NOT PUBLISH; NOT CUSTOMER ARTWORK. "+
       "The $199.99 field is a private placeholder, NOT retail.",
     blueprint_id:item.blueprintId,print_provider_id:providerId,
     variants:choices.map(c=>({
       id:c.variantId,price:COST_RECORD_PRICE_CENTS,is_enabled:true
     })),
     // Never copy a saved neck print; construct a new verified front only.
     print_areas:explicitFrontOnlyAreas(choices,imageId),
   };
   target=await directPrintifyPost(
     "https://api.printify.com/v1/shops/"+shopId+"/products.json",token,body);
   created=true;
 }
 if(!target.id||!/^[A-Za-z0-9_-]+$/.test(target.id))
   throw Error("Private supplier product ID could not be verified.");
 let full=await printify<ShopProduct>(
   "https://api.printify.com/v1/shops/"+shopId+
   "/products/"+encodeURIComponent(target.id)+".json",token);
 if(full.id!==target.id||full.title!==name||full.visible!==false||
    full.blueprint_id!==item.blueprintId||full.print_provider_id!==providerId)
   throw Error("Fresh supplier record identity mismatch: no cost approved.");
 const enabled=new Set((full.variants??[])
   .filter(v=>v.is_enabled===true).map(v=>v.id));
 if(enabled.size!==choices.length||choices.some(c=>!enabled.has(c.variantId)))
   throw Error("Supplier changed enabled private variants: no cost approved.");
 // The supplier may auto-populate neck artwork despite the front-only
 // CREATE request. One guarded partial PUT on this NEW, hidden record uses
 // only front placeholders (no images:[] / no dummy neck image). Afterward,
 // read the record back; do not approve if any extra position still prints.
 // Old neck-print and all public/customer products remain untouched.
 const hasExtraNeck=choices.some(c=>{
   const layout=diagnoseLayout(full,c.variantId,{
     position:c.printPosition,decoration_method:c.decorationMethod??undefined,
     width:c.printWidth,height:c.printHeight
   });
   return layout.extraPrintedPositions.some(p=>p.startsWith("neck/dtf"));
 });
 if(hasExtraNeck){
   const placeholderId=await safeCostArtwork(token);
   for(const c of choices){
     const groups=(full.print_areas??[])
       .filter(g=>g.variant_ids?.includes(c.variantId));
     if(groups.length!==1)throw Error(
       "Fresh product print group mismatch; no private correction performed.");
     const positions=groups[0].placeholders??[];
     const fronts=positions.filter(p=>
       p.position===c.printPosition&&
       p.decoration_method===c.decorationMethod&&
       p.images?.length===1&&p.images[0]?.id===placeholderId);
     if(fronts.length!==1||positions.some(p=>
       p!==fronts[0]&&(p.images?.length??0)>0&&
       (p.position!=="neck"||p.decoration_method!=="dtf"||
        !c.supportsBlankNeck)))
       throw Error("Supplier artwork differs from private front sample; "+
         "no supplier updates allowed.");
   }
   const complete=await completeFreshFrontOnlyUpdate({
     full,choices,imageId:placeholderId,token
   });
   const response=await fetch(
     "https://api.printify.com/v1/shops/"+shopId+
     "/products/"+encodeURIComponent(target.id)+".json",{
       method:"PUT",headers:{
         Authorization:"Bearer "+token,Accept:"application/json",
         "Content-Type":"application/json",
         "User-Agent":"NOVEA-Private-Front-Only-Complete-Variants"
       },
       cache:"no-store",signal:AbortSignal.timeout(26000),
       body:JSON.stringify(complete)
     });
   if(!response.ok){
     let detail="Supplier refused an explicitly unprinted neck.";
     try{
       const parsed=await response.json() as {
         message?:unknown;error?:unknown;errors?:unknown
       };
       const entries=parsed.errors&&typeof parsed.errors==="object"?
         Object.entries(parsed.errors).slice(0,2)
           .map(([key,value])=>key+": "+(
             typeof value==="string"?value:
             Array.isArray(value)?value.filter(x=>typeof x==="string").join(", "):
             "invalid print area")):[];
       detail=(entries.join("; ")||
         (typeof parsed.message==="string"?parsed.message:"")||
         (typeof parsed.error==="string"?parsed.error:"")||
         detail).replace(/[\r\n]+/g," ").slice(0,200);
     }catch{/* Do not expose raw API payload. */}
     throw Error("Printify rejected the one-time private front-only "+
       "layout update (HTTP "+response.status+"): "+detail+
       ". No supplier cost approved.");
   }
   full=await printify<ShopProduct>(
     "https://api.printify.com/v1/shops/"+shopId+
     "/products/"+encodeURIComponent(target.id)+".json",token);
   if(full.id!==target.id||full.title!==name||full.visible!==false||
      full.blueprint_id!==item.blueprintId||
      full.print_provider_id!==providerId)
     throw Error("Private record identity changed after front-only update.");
   // Confirm Printify did not change ANY enabled selection or private price.
   const before=complete.variants;
   const after=full.variants??[];
   if(after.length!==before.length||
      after.some(v=>{
       const saved=before.find(x=>x.id===v.id);
       return !saved||v.is_enabled!==saved.is_enabled||
         v.price!==saved.price;
      }))
     throw Error("Saved private variants or prices changed; quote on HOLD.");
 }
 const variants=choices.map(c=>{
   const costs=full.variants?.filter(v=>v.id===c.variantId&&
     v.is_enabled===true&&v.is_available!==false&&
     Number.isSafeInteger(v.cost)&&(v.cost??0)>0)??[];
   const layout=diagnoseLayout(full,c.variantId,{
     position:c.printPosition,decoration_method:c.decorationMethod??undefined,
     width:c.printWidth,height:c.printHeight
   });
   const cost=costs.length===1&&layout.matches?costs[0].cost!:null;
   const proposal=cost!==null?
     minimumRetail(cost,c.usShippingCents,seasonalSurchargeCents()):null;
   return {
     variantId:c.variantId,option:c.option,providerId,
     printPosition:c.printPosition,decorationMethod:c.decorationMethod,
     exactManufacturingCostCents:cost,
     observedCostNotApprovedCents:cost===null&&costs.length===1?
       costs[0].cost!:null,
     usShippingCents:c.usShippingCents,shippingMethod:c.shippingMethod,
     proposedRetailCents:proposal?.retailCents??null,
     modeledContributionCents:proposal?.contributionCents??null,
     status:proposal?"EXACT_FRONT_ONLY_PRICE_PROPOSAL_NOT_APPROVED":
       "HOLD_FRONT_ONLY_LAYOUT_OR_COST",
     diagnostic:costs.length!==1?
       "Supplier did not return exactly one enabled positive cost.":layout.reason
   };
 });
 const verified=variants.filter(v=>v.proposedRetailCents!==null).length;
 return {
   title:item.title,blueprintId:item.blueprintId,
   providerId,providerName:review.providerName,
   newPrivateRecordCreated:created,
   status:verified===variants.length?"ALL_FRONT_ONLY_COSTS_FOUND_NOT_FOR_SALE":
     verified>0?"PARTIAL_FRONT_ONLY_COSTS_HOLD":
       "HOLD_SUPPLIER_ADDED_PRINT_OR_MISSING_COST",
   verifiedOptions:verified,totalOptions:variants.length,variants,
   noCheckout:true,noPublishing:true,noOrders:true,
   noManufacturing:true,noPayments:true,retailApproved:false,
   originalNeckPrintRecordsUntouched:true,
   note:"Actual new private shop cost and saved one-sided layout verified. "+
     "Public catalog starting prices were not used."
 };
}

/** Creates at most ONE hidden Printify cost-only template for ONE approved
 * fixed supplier, containing at most FOUR already-audited printed SKUs.
 * No store registration, customer checkout, Printify publish, orders, charges
 * or manufacturing actions occur.
 */
export async function POST(request:Request){
 if(!(await isOwner(request)))
   return json({error:"Verified NOVÉA owner sign-in required."},403);
 const body=await request.json().catch(()=>null);
 const index=body?.index,providerId=body?.providerId;
 // New hidden record. Does NOT modify old neck-print records or public shop.
 if(body?.confirmed==="create_fresh_front_only_private_cost_only"){
   if(!Number.isSafeInteger(index)||index<0||
     index>=PENDING_MERCH_PRICE_REVIEW.length||
     !Number.isSafeInteger(providerId)||providerId<=0||providerId===99)
     return json({error:"Valid owner-selected supplier and style required."},400);
   const item=PENDING_MERCH_PRICE_REVIEW[index];
   if(!item||!CLEAN_FRONT_ONLY_ALLOWED.has(item.title))
     return json({error:"Only the four held clothing styles qualify."},409);
   try{
     const {token,shopId}=getPrintifyConfig();
     const providers=await printify<Provider[]>(
       "https://api.printify.com/v1/catalog/blueprints/"+
       item.blueprintId+"/print_providers.json",token);
     if(!Array.isArray(providers)||!providers.some(p=>p.id===providerId))
       return json({error:"Supplier no longer belongs to this exact garment blueprint."},409);
     return json(await prepareFreshFrontOnly({
       item,providerId,token,shopId:String(shopId)
     }));
   }catch(error){
     return json({
       title:item.title,providerId,status:"HOLD_FRESH_FRONT_ONLY_RECOVERY",
       error:error instanceof Error?error.message.slice(0,240):
         "Unable to confirm a new one-sided supplier price.",
       noCheckout:true,noPublishing:true,noOrders:true,
       noManufacturing:true,noPayments:true,retailApproved:false
     },409);
   }
 }
 const repairOnly=body?.confirmed==="repair_unpublished_neck_on_private_apparel_cost_record_only";
 if(!repairOnly&&body?.confirmed!=="prepare_unpublished_do_not_print_apparel_costs_only"||
   !Number.isSafeInteger(index)||index<0||index>=PENDING_MERCH_PRICE_REVIEW.length||
   !Number.isSafeInteger(providerId)||providerId<=0||providerId===99)
   return json({error:"Explicit owner approval and fixed provider selection required."},400);
 const item=PENDING_MERCH_PRICE_REVIEW[index];
 if(!item||!APPAREL_COST_ALLOWED.has(item.title))
   return json({error:"This style has no approved printed clothing cost preparation path."},409);
 // Never repurpose an alternate supplier for Baby & Kids without inspecting
 // its exact print layout and pricing, even if the ID appears in Printify.
 if(item.preferredProviderId&&item.preferredProviderId!==providerId)
   return json({error:"The fixed Baby & Kids supplier changed. Re-audit required."},409);
 try{
   const {token,shopId}=getPrintifyConfig();
   const source=await printify<Provider[]>(
     "https://api.printify.com/v1/catalog/blueprints/"+
       item.blueprintId+"/print_providers.json",token);
   if(!Array.isArray(source)||!source.some(p=>p.id===providerId))
     return json({error:"Supplier is no longer associated with this blueprint."},409);
   // Verify provider country, print layout and exact US shipping again.
   const stock=await shopInventory(String(shopId),token);
   const review=await supplierReview(item,providerId,token,stock,String(shopId));
   if(!("options" in review)||!Array.isArray(review.options))
     return json({title:item.title,status:"HOLD_NO_PRINTABLE_US_SHIPPING_SUPPLIER",
       supplierStatus:review.status,noCheckout:true,noOrders:true},409);
   const choices=review.options.slice(0,4) as CostCandidate[];
   if(!choices.length||choices.some(v=>!v.decorationMethod||
      !["dtg","dtf"].includes(v.decorationMethod)))
     return json({title:item.title,status:"HOLD_PRINT_METHOD_OR_VARIANT",
       noCheckout:true,noOrders:true},409);
   const name=COST_PREFIX+item.title+" — "+item.blueprintId+"-"+providerId;
   const found=stock.filter(x=>x.title===name);
   if(found.length>1)
     return json({title:item.title,status:"HOLD_DUPLICATE_PRIVATE_RECORDS",
       noCheckout:true,noOrders:true},409);
   let target=found[0],created=false;
   if(repairOnly&&!target)return json({
     title:item.title,status:"HOLD_PRIVATE_RECORD_NOT_FOUND",
     noCheckout:true,noOrders:true,noPublishing:true},409);
   if(target){
     const enabled=new Set((target.variants??[])
       .filter(v=>v.is_enabled===true).map(v=>v.id));
     if(!target.id||target.visible!==false||target.blueprint_id!==item.blueprintId||
       target.print_provider_id!==providerId||
       enabled.size!==choices.length||
       choices.some(v=>!enabled.has(v.variantId)))
       return json({title:item.title,status:"HOLD_EXISTING_PRIVATE_RECORD_CHANGED",
         noCheckout:true,noOrders:true},409);
   }else{
     const imageId=await safeCostArtwork(token);
     const payload={
       title:name,visible:false,
       description:"NOVÉA PRIVATE SUPPLIER COST REVIEW ONLY. "+
         "DO NOT PRINT, DO NOT PUBLISH, NO CUSTOMER ARTWORK. "+
         "$199.99 IS ONLY A PRIVATE PLACEHOLDER, NOT A RETAIL PRICE.",
       blueprint_id:item.blueprintId,
       print_provider_id:providerId,
       variants:choices.map(v=>({
         id:v.variantId,price:COST_RECORD_PRICE_CENTS,is_enabled:true
       })),
       print_areas:costPrintAreas(choices,imageId),
     };
     target=await directPrintifyPost("https://api.printify.com/v1/shops/"+
       shopId+"/products.json",token,payload);
     created=true;
     if(!target.id||target.visible!==false||
       target.blueprint_id!==item.blueprintId||
       target.print_provider_id!==providerId||
       target.title!==name)
       throw new Error("Unpublished supplier cost record identity needs manual review.");
   }
   let full=await printify<ShopProduct>(
     "https://api.printify.com/v1/shops/"+shopId+
       "/products/"+encodeURIComponent(target.id!)+".json",token);
   if(full.id!==target.id||full.visible!==false||full.title!==name||
      full.blueprint_id!==item.blueprintId||
      full.print_provider_id!==providerId)
     throw new Error("Exact unpublished supplier record could not be reverified.");
   let neckCorrectionStatus="Not attempted.";
   if(repairOnly){
     const imageId=await safeCostArtwork(token);
     const result=await repairPrivateNeckArtwork({
       full,name,token,shopId:String(shopId),imageId,choices
     });
     full=result.product;
     neckCorrectionStatus=result.note;
   }
   const rows=choices.map(v=>{
     const area:Area={
       position:v.printPosition,decoration_method:v.decorationMethod??undefined,
       width:v.printWidth,height:v.printHeight
     };
     const exact=full.variants?.filter(x=>x.id===v.variantId&&
       x.is_enabled===true&&x.is_available!==false&&
       Number.isSafeInteger(x.cost)&&(x.cost??0)>0)??[];
     const layout=diagnoseLayout(full,v.variantId,area);
     const cost=exact.length===1&&layout.matches
       ?exact[0].cost!:null;
     const diagnosis=exact.length!==1
       ?exact.length===0?"The supplier did not return an enabled positive SKU cost.":
         "Supplier returned duplicate positive costs for this SKU."
       :layout.reason;
     const surcharge=seasonalSurchargeCents();
     const proposal=cost===null?null:
       minimumRetail(cost,v.usShippingCents,surcharge);
     return {
       variantId:v.variantId,option:v.option,
       printPosition:v.printPosition,decorationMethod:v.decorationMethod,
       exactManufacturingCostCents:cost,
       observedCostNotApprovedCents:cost===null&&exact.length===1?
         exact[0].cost!:null,
       diagnostic:diagnosis,
       extraPrintedPositions:layout.extraPrintedPositions,
       usShippingCents:v.usShippingCents,shippingMethod:v.shippingMethod,
       seasonalShippingAllowanceCents:surcharge,
       proposedRetailCents:proposal?.retailCents??null,
       modeledContributionCents:proposal?.contributionCents??null,
       status:proposal?"EXACT_COST_FOUND_PRICE_PROPOSAL_ONLY":
         "HOLD_COST_OR_PRINT_LAYOUT_UNVERIFIED",
     };
   });
   return json({
     title:item.title,blueprintId:item.blueprintId,providerId,
     status:rows.some(x=>x.proposedRetailCents!==null)?
       "PRIVATE_COST_FOUND_NOT_FOR_SALE":"HOLD_COST_OR_PRINT_LAYOUT",
     createdPrivateCostTemplate:created,
     privateCostTemplateVerified:full.visible===false,
     neckCorrectionStatus,
     variants:rows,
     noCheckout:true,noSupplierPublishing:true,noOrders:true,
     noManufacturing:true,noPayments:true,retailApproved:false,
     note:"Owner-only unpublished DO NOT PRINT pricing evidence. "+
       "Review costs and proposed prices before enabling retail. "+
       "The supplier's US address is not proof of US factory origin."
   });
 }catch(error){
   return json({
     title:item.title,status:"HOLD_PRIVATE_COST_PREPARATION_FAILED",
     error:error instanceof Error?error.message.slice(0,180):
       "Cannot verify safe private cost template.",
     noCheckout:true,noOrders:true,noPublishing:true,noPayments:true
   },409);
 }
}
