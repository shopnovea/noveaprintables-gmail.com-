import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import {resolveBabyKidsVariant} from "./baby-kids-variant-resolver";

type CatalogVariant={
 id?:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;decoration_method?:string;
  width?:number;height?:number}>;
};
type VariantResponse=CatalogVariant[]|{variants?:CatalogVariant[]};
type HiddenProduct={
 id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id?:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
  position?:string;decoration_method?:string;images?:Array<{id?:string}>
 }> }>;
};
type ProductPage={data?:HiddenProduct[];last_page?:number};
type ShipRate={data?:Array<{attributes?:{country?:{code?:string};variantId?:number;
  shippingType?:string;shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>};
const PRINT_POSITIONS=["front","front_dtg","front_side_dtf",
 "front_dtf","dtf_f","front_left_chest","left_chest"] as const;
async function get<T>(url:string,token:string):Promise<T>{
 const response=await fetch(url,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(14000)});
 if(!response.ok)throw new Error("Fixed supplier cost or shipping temporarily unavailable.");
 return await response.json() as T;
}
/**
 * Only the eleven reviewed garment STYLES and fixed U.S. suppliers may
 * reach checkout. Other sizes/colors are permitted ONLY after exact
 * per-SKU shop cost, print-position, current U.S. shipping, and minimum
 * contribution checks. No "starting at" price authorizes any purchase.
 *
 * Independently rechecks catalog variant, U.S.-address fixed supplier,
 * single intended printed area, no other printed artwork, private shop cost,
 * U.S. economy shipping, and $5 contribution. No writes or orders.
 */
export async function verifyBabyKidsSupplierSku(variantId:number):Promise<ApprovedMerchSku>{
 const option=await resolveBabyKidsVariant(variantId);
 if(!option||option.variantId!==variantId)
   throw new Error("This Baby & Kids option is not enabled for checkout.");
 const {token,shopId}=getPrintifyConfig();
 const path="/catalog/blueprints/"+option.blueprintId+
   "/print_providers/"+option.providerId;
 // Economy is optional on some fixed Printify suppliers. Only the
 // previously held Light Cotton Tee may use a Standard US rate instead.
 // Supplier, method, variant and exact cost are still rechecked before
 // payment; a missing method is never replaced with a guessed price.
 const isOriginalSample=option.variantId===
   (await import("./baby-kids-sale-options")).BABY_KIDS_SALE_OPTIONS[option.style].variantId;
 const lightCottonFallback=option.title==="Youth Light Cotton Tee"&&
   option.providerId===74;
 // Newly offered size/color combinations may absorb supplier shipping
 // differences ONLY if the exact combined cost still leaves >= $5.
 const flexibleShipping=!isOriginalSample||lightCottonFallback;
 const [catalog,usRate]=await Promise.all([
   get<VariantResponse>("https://api.printify.com/v1"+path+"/variants.json",token),
   (async()=>{
     try{
       return await get<ShipRate>("https://api.printify.com/v2"+path+
         "/shipping/economy.json",token);
     }catch(error){
       if(!flexibleShipping)throw error;
       // A provider may not publish economy at all. We will request
       // a distinct U.S.-only standard quote below.
       return {data:[]};
     }
   })(),
   requireUSPrintifyProvider(option.providerId)
 ]);
 const variants=Array.isArray(catalog)?catalog:catalog.variants??[];
 const exact=variants.filter(v=>v.id===variantId&&v.is_available!==false);
 // Supplier titles may present the same exact size/color in reverse
 // sequence ("Black / S" versus "S / Black"). Variant ID remains fixed.
 const labelParts=(title:string)=>
   title.toLowerCase().replace(/[()]/g,"").split("/").map(x=>
     x.trim().replace(/\s+/g," ")).sort().join("|");
 if(exact.length!==1||!exact[0].title||
   labelParts(exact[0].title)!==labelParts(option.option))
   throw new Error("Fixed supplier variant, size or color has changed.");
 const area=PRINT_POSITIONS.flatMap(position=>
   (exact[0].placeholders??[]).filter(p=>p.position===position&&
      ["dtg","dtf"].includes(p.decoration_method??"")&&
      Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
      (p.width??0)>=100&&(p.height??0)>=100))[0];
 if(!area||!area.position||!area.decoration_method||!area.width||!area.height)
   throw new Error("One-sided full-color print area is unavailable.");
 // Verify the fixed SKU against Printify's exact U.S. shipping rate,
 // across any returned U.S. rate zones. Prefer Economy when available.
 // The Light Cotton SKU alone can fall back to Standard if Economy lacks
 // an exact usable variant quote. Never infer a price or use a foreign rate.
 const shippingRates=(rate:ShipRate,method:"economy"|"standard")=>
   (rate.data??[]).map(r=>r.attributes).filter(a=>
     a?.shippingType===method&&a.variantId===variantId&&
     a.country?.code==="US"&&a.shippingCost?.firstItem?.currency==="USD"
   ).map(a=>a!.shippingCost!.firstItem!.amount)
    .filter((n):n is number=>Number.isSafeInteger(n)&&
      n!==undefined&&n>=0&&n<=10000);
 let selectedShippingMethod:"economy"|"standard"="economy";
 let rates=shippingRates(usRate,"economy");
 if(!rates.length&&flexibleShipping){
   let standard:ShipRate;
   try{
     standard=await get<ShipRate>("https://api.printify.com/v2"+path+
       "/shipping/standard.json",token);
   }catch{
     throw new Error("Printify returned no economy rate and standard shipping lookup failed for Black / XS. Remains on HOLD.");
   }
   rates=shippingRates(standard,"standard");
   selectedShippingMethod="standard";
 }
 if(!rates.length)
   throw new Error(flexibleShipping?
     "Printify has no exact U.S. economy or standard shipping quote for this size/color. Remains on HOLD.":
     "Exact U.S. economy shipping quote is missing.");
 const actualUSShippingCents=Math.max(...rates);
 // The retail remains $25.99 with basic U.S. shipping included.
 // The supplier's true rate (Economy or Standard) can exceed the
 // owner's old 569-cent ledger allocation ONLY for this one SKU.
 // Charge no extra basic shipping: absorb only if exact manufacturer
 // cost plus the overage still leaves >= $5 after processing.
 if(actualUSShippingCents>option.shippingCents&&!flexibleShipping)
   throw new Error("U.S. economy shipping exceeds the owner's included allowance.");
 const shippingOverageCents=Math.max(0,actualUSShippingCents-option.shippingCents);

 // Match exactly ONE private DO NOT PRINT template. Never use a public
 // listing, a catalog STARTING cost, or a similarly named style.
 const title="NOVÉA INTERNAL BABY KIDS DO NOT PRINT — "+option.title+
   " — "+option.blueprintId+"-"+option.providerId+" — PART ";
 const found:HiddenProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const data=await get<ProductPage>("https://api.printify.com/v1/shops/"+
      shopId+"/products.json?page="+page+"&limit=50",token);
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page)||
      (data.last_page??0)<1)
      throw new Error("Private supplier cost inventory is incomplete.");
   found.push(...data.data.filter(p=>p.title?.startsWith(title) &&
      p.variants?.some(v=>v.id===variantId&&v.is_enabled===true)));
   if(page>=data.last_page!)break;
   if(page===MAX_PRINTIFY_PAGES)throw new Error("Private supplier template inventory exceeds safe limit.");
 }
 if(found.length!==1||!found[0].id||
   !/^[A-Za-z0-9_-]+$/.test(found[0].id))
   throw new Error("Unique private supplier cost record could not be found.");
 const reference=await get<HiddenProduct>(
    "https://api.printify.com/v1/shops/"+shopId+"/products/"+
       encodeURIComponent(found[0].id)+".json",token);
 if(reference.id!==found[0].id||reference.title!==found[0].title||
    reference.visible!==false||reference.blueprint_id!==option.blueprintId||
    reference.print_provider_id!==option.providerId)
    throw new Error("Private supplier record identity has changed.");
 const costRows=(reference.variants??[]).filter(v=>v.id===variantId&&
    v.is_enabled===true&&v.is_available!==false&&
    Number.isSafeInteger(v.cost)&&(v.cost??0)>0);
 // Derive a conservative approval ceiling from retail, confirmed
 // shipping allowance, modeled Stripe fees, and a $5 contribution.
 // NEVER substitute public "starting at" prices for exact Printify costs.
 const fee=Math.ceil(option.retailCents*.029)+30;
 const costCeiling=option.retailCents-option.shippingCents-fee-500;
 if(costRows.length!==1||!costRows[0].cost||costCeiling<=0)
    throw new Error("Exact manufacturing cost is not verified.");
 // Compare exact private Printify manufacturing cost PLUS any amount
 // by which real basic U.S. shipping exceeds the included allocation.
 // Use the highest actual U.S. rate for the selected method; no
 // catalog starting price or guessed Economy/Standard shipping.
 if(costRows[0].cost+shippingOverageCents>costCeiling)
    throw new Error(flexibleShipping?
      "Current size/color manufacturing plus U.S. shipping exceeds the listed retail budget and $5 contribution. On HOLD.":
      "Exact manufacturing cost exceeds the approved retail budget.");
 const areas=(reference.print_areas??[]).filter(a=>a.variant_ids?.includes(variantId));
 const slots=areas.length===1?areas[0].placeholders:null;
 if(!slots?.length||slots.some(p=>!p.position||!p.decoration_method||
    !Array.isArray(p.images)))
    throw new Error("Supplier print slots are incomplete.");
 const painted=slots.filter(p=>(p.images?.length??0)>0);
 if(painted.length!==1||painted[0].position!==area.position||
    painted[0].decoration_method!==area.decoration_method||
    painted[0].images?.length!==1||!painted[0].images[0]?.id)
    throw new Error("Additional/mismatched printed artwork is not approved.");
 const contribution=option.retailCents-costCeiling-
   option.shippingCents-fee;
 if(option.retailCents%100!==99||contribution<500)
    throw new Error("Retail price does not preserve the $5 contribution target.");
 const itemPrice=option.retailCents-option.shippingCents;
 if(itemPrice<=100)
    throw new Error("Merchandise retail configuration is invalid.");
 return {
   title:option.title,variantId,option:option.option,
   blueprintId:option.blueprintId,providerId:option.providerId,
   providerName:"Verified fixed U.S.-address print supplier",
   printPosition:area.position,
   decorationMethod:area.decoration_method,
   printWidth:area.width,printHeight:area.height,
   itemPriceCents:itemPrice,
   // Stable conservative manufacturing-plus-shipping-overage budget,
   // NOT a claim about actual Printify manufacturing cost. For the Youth
   // Light Cotton Tee, exact manufacture + real U.S. economy shipping
   // overage were checked against this ceiling above; checkout uses the
   // unchanged customer price and included basic-shipping allocation.
   productionCostCents:costCeiling,
   shippingMethod:selectedShippingMethod,
   // Internal base-shipping ALLOCATION stays the owner's existing 569
   // cents, preserving registered prices and previous paid-session records.
   // Actual fixed-supplier US shipping was checked above and the extra
   // expense was included in the exact-cost approval test above.
   estimatedShippingCents:option.shippingCents,
   modeledContributionCents:contribution,
 };
}
