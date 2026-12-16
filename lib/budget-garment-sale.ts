import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";

/** Only exact fixed U.S.-provider SKU configurations whose manufacturing
 * cost and shipping were recovered from private Printify templates by owner.
 * A public "starting at" price never authorizes checkout. Explicit
 * owner activation of matching seller rows AND this production flag are
 * required; every payment path independently rechecks Printify.
 */
export const BUDGET_GARMENT_ROWS=[
 {title:"Kids Heavy Cotton™ Tee",category:"Baby & Kids",
  brand:"Gildan 5000B",option:"S / Black",
  blueprintId:157,providerId:61,variantId:38526,
  position:"front",method:"dtg",width:2228,height:2733,
  shippingMethod:"economy",costCents:1346,shippingCents:449,
  retailCents:2499},
 {title:"Youth Easy Cotton Tee",category:"Baby & Kids",
  brand:"Port & Company PC43Y",option:"S / Jet Black",
  blueprintId:3125,providerId:74,variantId:179114,
  position:"front_dtg",method:"dtg",width:3000,height:3600,
  shippingMethod:"standard",costCents:1099,shippingCents:569,
  retailCents:2399},
 {title:"Unisex CVC Three-Quarter Sleeve Tee",category:"Clothing",
  brand:"American Apparel 2003CVC",option:"S / White/ Heather Cardinal",
  blueprintId:5949,providerId:74,variantId:261570,
  position:"front_dtg",method:"dtg",width:3528,height:4536,
  shippingMethod:"standard",costCents:1786,shippingCents:569,
  retailCents:3099},
 {title:"Unisex Tri-Blend 3\\4 Raglan Tee",category:"Clothing",
  brand:"Next Level 6051",option:"Premium Heather / Vintage Black / S",
  blueprintId:147,providerId:29,variantId:38037,
  position:"front",method:"dtg",width:3319,height:3761,
  shippingMethod:"economy",costCents:2337,shippingCents:449,
  retailCents:3499}
] as const;
export type BudgetGarment=(typeof BUDGET_GARMENT_ROWS)[number];
const PREFIX="NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — ";
const allIds=BUDGET_GARMENT_ROWS.map(r=>r.variantId);
if(new Set(allIds).size!==allIds.length)
 throw Error("NOVÉA budget garment supplier variant identity duplicated.");

export function budgetGarmentSku(id:number):ApprovedMerchSku|null{
 if(process.env.NOVEA_BUDGET_GARMENTS_FOR_SALE!=="true")return null;
 const row=BUDGET_GARMENT_ROWS.find(r=>r.variantId===id);
 return row?proposalSku(row):null;
}
export function budgetGarmentSkus():ApprovedMerchSku[]{
 return process.env.NOVEA_BUDGET_GARMENTS_FOR_SALE==="true"
  ?BUDGET_GARMENT_ROWS.map(proposalSku):[];
}
export function privateBudgetGarmentSku(id:number):ApprovedMerchSku|null{
 const row=BUDGET_GARMENT_ROWS.find(r=>r.variantId===id);
 return row?proposalSku(row):null;
}
function proposalSku(row:BudgetGarment):ApprovedMerchSku{
 const fee=Math.ceil(row.retailCents*.029)+30;
 const contrib=row.retailCents-row.costCents-row.shippingCents-fee;
 return {
  title:row.title,variantId:row.variantId,option:row.option,
  blueprintId:row.blueprintId,providerId:row.providerId,
  providerName:"Verified fixed U.S.-address Printify provider",
  printPosition:row.position,printPositions:[row.position],
  decorationMethod:row.method,printWidth:row.width,
  printHeight:row.height,
  itemPriceCents:row.retailCents-row.shippingCents,
  productionCostCents:row.costCents,
  estimatedShippingCents:row.shippingCents,
  shippingMethod:row.shippingMethod,
  modeledContributionCents:contrib,
 };
}
type Provider={id?:number;country?:string;location?:{country?:string}};
type Blueprint={id?:number;title?:string};
type Area={position?:string;decoration_method?:string;
 width?:number;height?:number;images?:Array<{id?:string}>};
type Variant={id?:number;title?:string;is_available?:boolean;
 placeholders?:Area[]};
type Variants=Variant[]|{variants?:Variant[]};
type Rates={data?:Array<{attributes?:{country?:{code?:string};
 variantId?:number;shippingType?:string;
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>};
type HiddenProduct={
 id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;
 variants?:Array<{id?:number;is_enabled?:boolean;is_available?:boolean;
  cost?:number;price?:number}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Area[]}>;
};
type Products={data?:HiddenProduct[];last_page?:number};
async function read<T>(url:string,token:string):Promise<T>{
 if(!/^https:\/\/api\.printify\.com\/v[12]\/(?:catalog\/|shops\/[0-9]+\/products)/.test(url))
  throw Error("Unapproved supplier route.");
 const r=await fetch(url,{headers:{
  Authorization:"Bearer "+token,Accept:"application/json"
 },cache:"no-store",signal:AbortSignal.timeout(13500)});
 if(!r.ok)throw Error("Supplier API currently unavailable (HTTP "+r.status+").");
 return await r.json() as T;
}
/** No writes or orders. For a single fixed budget garment:
 * blueprint, U.S. provider, catalog variant, exact intended front-only
 * placeholder, current U.S. shipping, unique hidden private template,
 * current exact manufacturing cost and no second printed position.
 */
export async function verifyBudgetGarment(
 sku:ApprovedMerchSku
):Promise<{verified:true;variantId:number;productionCostCents:number;
 usShippingCents:number}>{
 const row=BUDGET_GARMENT_ROWS.find(x=>x.variantId===sku.variantId);
 if(!row||sku.title!==row.title||sku.blueprintId!==row.blueprintId||
    sku.providerId!==row.providerId||sku.itemPriceCents!==
      row.retailCents-row.shippingCents||
    sku.printPosition!==row.position||sku.decorationMethod!==row.method||
    sku.printWidth!==row.width||sku.printHeight!==row.height||
    sku.productionCostCents!==row.costCents||
    sku.estimatedShippingCents!==row.shippingCents||
    sku.shippingMethod!==row.shippingMethod)
  throw Error("Price, supplier, variant or print area differs from fixed owner-reviewed quote.");
 await requireUSPrintifyProvider(row.providerId);
 const {token,shopId}=getPrintifyConfig();
 const base="/catalog/blueprints/"+row.blueprintId+
   "/print_providers/"+row.providerId;
 const [blueprint,provider,raw,shipping]=await Promise.all([
  read<Blueprint>("https://api.printify.com/v1/catalog/blueprints/"+
   row.blueprintId+".json",token),
  read<Provider>("https://api.printify.com/v1/catalog/print_providers/"+
   row.providerId+".json",token),
  read<Variants>("https://api.printify.com/v1"+base+"/variants.json",token),
  read<Rates>("https://api.printify.com/v2"+base+
   "/shipping/"+row.shippingMethod+".json",token)
 ]);
 if(blueprint.id!==row.blueprintId||blueprint.title!==row.title||
    provider.id!==row.providerId||
    (provider.location?.country??provider.country)!=="US")
  throw Error("Supplier changed the blueprint or is no longer U.S.-addressed.");
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const same=variants.filter(v=>v.id===row.variantId&&v.is_available!==false);
 const normalize=(x:string)=>x.toLowerCase().replace(/\s+/g,"").replace(/[\\]/g,"/");
 if(same.length!==1||!same[0].title||
   normalize(same[0].title)!==normalize(row.option))
  throw Error("Exact supplier size/color no longer matches.");
 // Catalog may contain blank/unused back print positions. That is okay
 // ONLY if the hidden fixed shop template uses exactly one painted front.
 const front=(same[0].placeholders??[]).filter(p=>
   p.position===row.position&&p.decoration_method===row.method&&
   p.width===row.width&&p.height===row.height);
 if(front.length!==1||(same[0].placeholders??[])
   .some(p=>/neck|label/i.test(p.position??"")))
  throw Error("Supplier print position changed or unwanted neck printing is exposed.");
 const amounts=(shipping.data??[]).flatMap(q=>{
  const a=q.attributes,z=a?.shippingCost?.firstItem;
  return a?.shippingType===row.shippingMethod&&
    a.variantId===row.variantId&&a.country?.code==="US"&&
    z?.currency==="USD"&&Number.isSafeInteger(z.amount)&&
    (z.amount??-1)>=0?[z.amount!]:[];
 });
 if(!amounts.length||Math.max(...amounts)>row.shippingCents)
  throw Error("U.S. supplier shipping exceeds the approved included amount.");
 const title=PREFIX+row.title+" — "+row.blueprintId+"-"+
   row.providerId+"-"+row.variantId;
 const matches:HiddenProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const list=await read<Products>("https://api.printify.com/v1/shops/"+
    shopId+"/products.json?page="+page+"&limit=50",token);
  if(!Array.isArray(list.data)||!Number.isSafeInteger(list.last_page)||
     list.last_page!<1)
   throw Error("Unpublished supplier cost inventory incomplete.");
  matches.push(...list.data.filter(x=>x.title===title));
  if(page>=list.last_page!)break;
  if(page===MAX_PRINTIFY_PAGES)throw Error("Hidden supplier inventory exceeded review limit.");
 }
 if(matches.length!==1||!matches[0].id||
    !/^[A-Za-z0-9_-]+$/.test(matches[0].id))
  throw Error("Exactly one original private U.S. garment quote required.");
 const saved=await read<HiddenProduct>(
  "https://api.printify.com/v1/shops/"+shopId+"/products/"+
    encodeURIComponent(matches[0].id)+".json",token);
 if(saved.id!==matches[0].id||saved.title!==title||
   saved.visible!==false||saved.blueprint_id!==row.blueprintId||
   saved.print_provider_id!==row.providerId)
  throw Error("Private manufacturing cost record is no longer an exact match.");
 const enabled=(saved.variants??[]).filter(v=>v.is_enabled===true);
 if(enabled.length!==1||enabled[0].id!==row.variantId||
    enabled[0].cost!==row.costCents||
    enabled[0].price!==19999||enabled[0].is_available===false)
  throw Error("Manufacturing cost, sample SKU or placeholder price changed.");
 const groups=(saved.print_areas??[]).filter(g=>
  g.variant_ids?.includes(row.variantId));
 if(groups.length!==1||!Array.isArray(groups[0].placeholders))
  throw Error("Saved supplier print-area groups are incomplete.");
 const areas=groups[0].placeholders!;
 const painted=areas.filter(x=>(x.images?.length??0)>0);
 if(areas.some(x=>!Array.isArray(x.images))||
    painted.length!==1||painted[0].position!==row.position||
    painted[0].decoration_method!==row.method||
    painted[0].images?.length!==1||
    !painted[0].images?.[0]?.id)
  throw Error("An extra printed position or missing supplier front art was detected.");
 const fee=Math.ceil(row.retailCents*.029)+30;
 const seasonal=Date.now()>=Date.UTC(2026,9,15)&&
   Date.now()<Date.UTC(2027,0,18)?40:0;
 if(row.retailCents-row.costCents-Math.max(...amounts)-fee-seasonal<500)
  throw Error("Actual U.S. shipping/cost exceeds approved $5 contribution minimum.");
 return {verified:true,variantId:row.variantId,
  productionCostCents:row.costCents,usShippingCents:Math.max(...amounts)};
}
