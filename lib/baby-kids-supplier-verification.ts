import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import {babyKidsSaleOption} from "./baby-kids-sale-options";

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
 * Only 11 EXACT, explicitly approved sample SKU IDs can reach a Stripe session.
 * All other Baby & Kids variants remain browse-only, even when they have
 * private cost-review records.
 *
 * Independently rechecks catalog variant, U.S.-address fixed supplier,
 * single intended printed area, no other printed artwork, private shop cost,
 * U.S. economy shipping, and $5 contribution. No writes or orders.
 */
export async function verifyBabyKidsSupplierSku(variantId:number):Promise<ApprovedMerchSku>{
 const option=babyKidsSaleOption(variantId);
 if(!option||option.variantId!==variantId)
   throw new Error("This Baby & Kids option is not enabled for checkout.");
 const {token,shopId}=getPrintifyConfig();
 const path="/catalog/blueprints/"+option.blueprintId+
   "/print_providers/"+option.providerId;
 const [catalog,usRate]=await Promise.all([
   get<VariantResponse>("https://api.printify.com/v1"+path+"/variants.json",token),
   get<ShipRate>("https://api.printify.com/v2"+path+
      "/shipping/economy.json",token),
   requireUSPrintifyProvider(option.providerId)
 ]);
 const variants=Array.isArray(catalog)?catalog:catalog.variants??[];
 const exact=variants.filter(v=>v.id===variantId&&v.is_available!==false);
 // Supplier titles may present the same exact size/color in reverse
 // sequence ("Black / S" versus "S / Black"). Variant ID remains fixed.
 const labelParts=(title:string)=>
   title.toLowerCase().replace(/[()]/g,"").split("/").map(x=>
     x.trim().replace(/\\s+/g," ")).sort().join("|");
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
 // All U.S. zone rates must be covered, not merely the lowest estimate.
 const rates=(usRate.data??[]).map(r=>r.attributes).filter(a=>
   a?.shippingType==="economy"&&a.variantId===variantId&&
   a.country?.code==="US"&&a.shippingCost?.firstItem?.currency==="USD"
 ).map(a=>a!.shippingCost!.firstItem!.amount)
  .filter((n):n is number=>Number.isSafeInteger(n)&&n!==undefined&&n>=0);
 if(!rates.length||Math.max(...rates)>option.shippingCents)
   throw new Error("U.S. economy shipping exceeds the owner's included allowance.");

 // Match exactly ONE private DO NOT PRINT template. Never use a public
 // listing, a catalog STARTING cost, or a similarly named style.
 const title="NOVÉA INTERNAL BABY KIDS DO NOT PRINT — "+option.title+
   " — "+option.blueprintId+"-"+option.providerId+" — PART ";
 const found:HiddenProduct[]=[];
 for(let page=1;page<=20;page++){
   const data=await get<ProductPage>("https://api.printify.com/v1/shops/"+
      shopId+"/products.json?page="+page+"&limit=50",token);
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page)||
      (data.last_page??0)<1)
      throw new Error("Private supplier cost inventory is incomplete.");
   found.push(...data.data.filter(p=>p.title?.startsWith(title) &&
      p.variants?.some(v=>v.id===variantId&&v.is_enabled===true)));
   if(page>=data.last_page!)break;
   if(page===20)throw new Error("Private supplier template inventory exceeds safe limit.");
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
 if(costRows.length!==1||!costRows[0].cost||
    costRows[0].cost>costCeiling||costCeiling<=0)
    throw new Error("Exact manufacturing cost exceeds the approved retail budget.");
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
   // Ceiling, not an asserted supplier manufacturing quote. The exact
   // Printify manufacturing cost was checked above.
   productionCostCents:costCeiling,
   shippingMethod:"economy",
   estimatedShippingCents:option.shippingCents,
   modeledContributionCents:contribution,
 };
}
