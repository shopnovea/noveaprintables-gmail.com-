import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";

/** One fixed, owner-priced Sport-Tek long-sleeve replacement for held Bella+Canvas youth jersey.
 * NOT the held Bella+Canvas garment. The approved Sport-Tek YST350LS
 * Black / Small private FRONT-ONLY cost record is independently checked.
 * Do not overwrite the existing active Atomic Blue / Small seller listing.
 */
export const LONG_SLEEVE_REPLACEMENT_FIXED={
 title:"Youth Long Sleeve Competitor Tee (Sport-Tek Front Print)",
 option:"Black / S",
 blueprintId:1141,
 providerId:217,
 variantId:87633,
 manufacturingCents:1818,
 usShippingCents:449,
 retailCents:2999,
 width:2228,
 height:2733,
 position:"front",
 method:"dtf",
} as const;
const PRIVATE_TITLE="NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — "+
  "Youth Long Sleeve Competitor Tee — 1141-217-87633";

type Blueprint={id?:number;title?:string};
type Area={position?:string;decoration_method?:string;
 width?:number;height?:number;images?:Array<{id?:string}>};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type Catalog=Variant[]|{variants?:Variant[]};
type Rates={data?:Array<{attributes?:{shippingType?:string;
 variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>};
type Product={
 id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;
 variants?:Array<{id?:number;cost?:number;is_enabled?:boolean;
  is_available?:boolean}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Area[]}>;
};
type Shop={data?:Product[];last_page?:number};

async function read<T>(url:string,token:string):Promise<T>{
 if(!/^https:\/\/api\.printify\.com\/v[12]\/(?:catalog\/|shops\/[0-9]+\/products)/.test(url))
  throw Error("Unapproved Printify supplier endpoint.");
 const response=await fetch(url,{headers:{Authorization:"Bearer "+token,
  Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(13500)});
 if(!response.ok)throw Error("Live supplier lookup HTTP "+response.status);
 return await response.json() as T;
}
function quote():ApprovedMerchSku{
 const c=LONG_SLEEVE_REPLACEMENT_FIXED;
 return {
  title:c.title,variantId:c.variantId,option:c.option,
  blueprintId:c.blueprintId,providerId:c.providerId,
  providerName:"Fulfill Engine — U.S.-address supplier",
  printPosition:c.position,printPositions:[c.position],
  decorationMethod:c.method,printWidth:c.width,printHeight:c.height,
  itemPriceCents:c.retailCents-c.usShippingCents,
  productionCostCents:c.manufacturingCents,
  shippingMethod:"economy",
  estimatedShippingCents:c.usShippingCents,
  modeledContributionCents:c.retailCents-c.manufacturingCents-
   c.usShippingCents-(Math.ceil(c.retailCents*.029)+30)
 };
}
export function longSleeveReplacementSkus():ApprovedMerchSku[]{
 return process.env.NOVEA_LONG_SLEEVE_REPLACEMENT_FOR_SALE==="true"?[quote()]:[];
}
export function longSleeveReplacementSku(id:number):ApprovedMerchSku|null{
 return id===LONG_SLEEVE_REPLACEMENT_FIXED.variantId&&
   process.env.NOVEA_LONG_SLEEVE_REPLACEMENT_FOR_SALE==="true"?quote():null;
}
/** Called during checkout and before owner release. READ-ONLY; never creates
 * Printify products, Stripe sessions, seller rows or supplier orders.
 * A different printed location, provider, color, cost or basic US shipping
 * rate is a hard HOLD. One option, one garment, one printed front area.
 */
export async function verifyLongSleeveReplacementSupplier(
 sku:ApprovedMerchSku=quote()
):Promise<ApprovedMerchSku>{
 const c=LONG_SLEEVE_REPLACEMENT_FIXED;
 if(sku.title!==c.title||sku.variantId!==c.variantId||
    sku.blueprintId!==c.blueprintId||sku.providerId!==c.providerId||
    sku.itemPriceCents!==c.retailCents-c.usShippingCents||
    sku.printPosition!==c.position||sku.decorationMethod!==c.method||
    sku.printWidth!==c.width||sku.printHeight!==c.height)
  throw Error("Replacement variant differs from approved exact-cost record.");
 await requireUSPrintifyProvider(c.providerId);
 const {token,shopId}=getPrintifyConfig();
 const base="/catalog/blueprints/"+c.blueprintId+
  "/print_providers/"+c.providerId;
 const [blueprint,raw,rates]=await Promise.all([
  read<Blueprint>("https://api.printify.com/v1/catalog/blueprints/"+
   c.blueprintId+".json",token),
  read<Catalog>("https://api.printify.com/v1"+base+"/variants.json",token),
  read<Rates>("https://api.printify.com/v2"+base+
   "/shipping/economy.json",token)
 ]);
 if(blueprint.id!==c.blueprintId||
   blueprint.title!=="Youth Long Sleeve Competitor Tee")
  throw Error("Supplier changed the replacement garment identity.");
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const current=variants.filter(v=>v.id===c.variantId&&v.is_available!==false);
 const label=(s:string)=>s.toLowerCase().split("/").map(x=>x.trim()).sort().join("|");
 if(current.length!==1||!current[0].title||
   label(current[0].title)!==label(c.option))
  throw Error("Black / Small long-sleeve supplier option is not currently available.");
 if((current[0].placeholders??[]).some(a=>/neck|label/i.test(a.position??""))||
   (current[0].placeholders??[]).filter(a=>
    a.position===c.position&&a.decoration_method===c.method&&
    a.width===c.width&&a.height===c.height).length!==1)
  throw Error("Unapproved neck print or changed exact front DTF print area.");
 const usShipping=(rates.data??[]).flatMap(r=>{
  const a=r.attributes,s=a?.shippingCost?.firstItem;
  return a?.variantId===c.variantId&&a.shippingType==="economy"&&
    a.country?.code==="US"&&s?.currency==="USD"&&
    Number.isSafeInteger(s.amount)&&(s.amount??-1)>=0?[s.amount!]:[];
 });
 if(!usShipping.length||Math.max(...usShipping)>c.usShippingCents)
  throw Error("Live U.S. supplier shipping exceeds the approved included rate.");
 const matching:Product[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const list=await read<Shop>("https://api.printify.com/v1/shops/"+
   shopId+"/products.json?page="+page+"&limit=50",token);
  if(!Array.isArray(list.data)||!Number.isSafeInteger(list.last_page)||
    list.last_page!<1)
   throw Error("Unpublished supplier cost inventory incomplete.");
  matching.push(...list.data.filter(x=>x.title===PRIVATE_TITLE));
  if(page>=list.last_page!)break;
  if(page===MAX_PRINTIFY_PAGES)throw Error("Private cost inventory has exceeded review cap.");
 }
 if(matching.length!==1||!matching[0].id)
  throw Error("Exactly one original private front-only cost record required.");
 const saved=await read<Product>("https://api.printify.com/v1/shops/"+
  shopId+"/products/"+encodeURIComponent(matching[0].id)+".json",token);
 if(saved.id!==matching[0].id||saved.title!==PRIVATE_TITLE||
   saved.visible!==false||saved.blueprint_id!==c.blueprintId||
   saved.print_provider_id!==c.providerId)
  throw Error("Verified supplier private record changed.");
 const active=(saved.variants??[]).filter(x=>x.is_enabled===true);
 if(active.length!==1||active[0].id!==c.variantId||
   active[0].is_available===false||
   !Number.isSafeInteger(active[0].cost)||
   active[0].cost!==c.manufacturingCents)
  throw Error("Supplier manufacturing cost or approved option changed.");
 const groups=(saved.print_areas??[]).filter(x=>x.variant_ids?.includes(c.variantId));
 if(groups.length!==1||!Array.isArray(groups[0].placeholders))
  throw Error("One complete supplier front-print area group is required.");
 const parts=groups[0].placeholders!;
 if(parts.some(x=>!Array.isArray(x.images))||
   parts.some(x=>(x.images?.length??0)>0&&
     !(x.position===c.position&&x.decoration_method===c.method&&
       x.images?.length===1&&!!x.images[0]?.id))||
   parts.filter(x=>x.position===c.position&&
     x.decoration_method===c.method&&x.images?.length===1&&
     !!x.images[0]?.id).length!==1)
   throw Error("An additional print location (including neck) or missing front art requires HOLD.");
 const fee=Math.ceil(c.retailCents*.029)+30;
 const holiday=Date.now()>=Date.UTC(2026,9,15)&&
   Date.now()<Date.UTC(2027,0,18)?40:0;
 if(c.retailCents-c.manufacturingCents-Math.max(...usShipping)-
   fee-holiday<500)
  throw Error("Current supplier price falls below the approved contribution target.");
 return sku;
}
