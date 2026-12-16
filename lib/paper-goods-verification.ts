import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import {getPrintifyConfig,printifyRequest} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import {paperGoodsSaleSku,paperGoodsContributionCents} from "./paper-goods-sale";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";

type Provider={id?:number;country?:string;location?:{country?:string}};
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;cost?:number;is_available?:boolean;is_enabled?:boolean;placeholders?:Area[]};
type Catalog=Variant[]|{variants?:Variant[]};
type Product={id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
 variants?:Variant[];print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
  position?:string;decoration_method?:string;images?:Array<{id?:string}>}>}>};
type ShopPage={data?:Product[];last_page?:number};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Shipping={data?:Array<{attributes?:{shippingType?:string;variantId?:number;country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;

const getV2=async<T>(path:string,token:string):Promise<T>=>{
 const res=await fetch("https://api.printify.com/v2"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(14000)});
 if(!res.ok)throw Error("Current supplier delivery quote unavailable.");
 return res.json() as Promise<T>;
};

/** Fail-closed before merchandise availability, live checkout, or registration.
 * Checks owner-approved SKU, US manufacturing origin, print pixels/method,
 * exact full-printed hidden shop cost, current US shipping, and >=$8 modeled
 * contribution including seasonal reserve. No charges or supplier writes.
 */
export async function verifyPaperGoodsSupplierSku(sku:ApprovedMerchSku){
 const approved=paperGoodsSaleSku(sku.variantId);
 if(!approved||approved.title!==sku.title||
   approved.blueprintId!==sku.blueprintId||approved.providerId!==sku.providerId||
   approved.itemPriceCents!==sku.itemPriceCents||
   approved.productionCostCents!==sku.productionCostCents||
   approved.estimatedShippingCents!==sku.estimatedShippingCents)
  throw Error("Paper product is not on the exact owner-approved price list.");
 await requireUSPrintifyProvider(sku.providerId);
 const {token,shopId}=getPrintifyConfig();
 const base="/catalog/blueprints/"+sku.blueprintId+"/print_providers/"+sku.providerId;
 const [provider,raw,methods,rates]=await Promise.all([
  printifyRequest<Provider>("/catalog/print_providers/"+sku.providerId+".json"),
  printifyRequest<Catalog>(base+"/variants.json"),
  getV2<Methods>(base+"/shipping.json",token),
  getV2<Shipping>(base+"/shipping/"+sku.shippingMethod+".json",token)
 ]);
 if(provider.id!==sku.providerId||(provider.location?.country??provider.country)!=="US")
  throw Error("Supplier does not have a confirmed U.S. manufacturing location.");
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const found=variants.filter(v=>v.id===sku.variantId&&v.is_available!==false);
 if(found.length!==1)throw Error("Exact printed paper variant is unavailable.");
 const matched=(found[0].placeholders??[]).filter(p=>
  p.position===sku.printPosition&&p.width===sku.printWidth&&
  p.height===sku.printHeight&&typeof p.decoration_method==="string");
 if(matched.length!==1)throw Error("Print pixels or method no longer match the approved option.");
 const method=matched[0].decoration_method;
 if(!(methods.data??[]).some(m=>m.attributes?.name===sku.shippingMethod))
  throw Error("Approved basic U.S. shipping service is unavailable.");
 const ship=(rates.data??[]).flatMap(r=>{
  const a=r.attributes,c=a?.shippingCost?.firstItem;
  return a?.variantId===sku.variantId&&a?.shippingType===sku.shippingMethod&&
   a?.country?.code==="US"&&c?.currency==="USD"&&
   Number.isSafeInteger(c.amount)&&(c.amount??-1)>=0?[c.amount!]:[];
 });
 if(!ship.length)throw Error("A confirmed basic U.S. shipping quote is missing.");
 const actualShipping=Math.max(...ship);
 if(actualShipping>sku.estimatedShippingCents)
  throw Error("Shipping price exceeds the approved amount.");
 const expectedTitle="NOVÉA PRIVATE PAPER-GOODS COST DO NOT PRINT — "+
  sku.blueprintId+"-"+sku.providerId+"-"+sku.variantId;
 let count=0,full:Product|null=null,done=false;
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const list=await printifyRequest<ShopPage>("/shops/"+shopId+
   "/products.json?page="+page+"&limit=50");
  if(!Array.isArray(list.data)||!Number.isSafeInteger(list.last_page)||
     list.last_page<1||list.last_page>MAX_PRINTIFY_PAGES)throw Error("Supplier cost inventory cannot be verified.");
  for(const p of list.data){
   if(p.title!==expectedTitle)continue;
   count++;
   if(!p.id||!/^[a-z0-9_-]+$/i.test(p.id))
    throw Error("Supplier template identifier is invalid.");
   full=await printifyRequest<Product>("/shops/"+shopId+"/products/"+p.id+".json");
  }
  if(page>=list.last_page){done=true;break;}
 }
 if(!done||count!==1||!full||full.visible!==false||
   full.title!==expectedTitle||full.blueprint_id!==sku.blueprintId||
   full.print_provider_id!==sku.providerId)
  throw Error("Private Printify supplier cost record is missing or duplicated.");
 const costs=full.variants?.filter(v=>v.id===sku.variantId&&v.is_enabled===true&&
  v.is_available!==false&&Number.isSafeInteger(v.cost)&&
  (v.cost??0)>0)??[];
 const groups=full.print_areas?.filter(a=>a.variant_ids?.includes(sku.variantId))??[];
 if(costs.length!==1||groups.length!==1)throw Error("Exact regular manufacturing cost missing.");
 const placeholders=groups[0].placeholders??[];
 const printed=placeholders.filter(x=>(x.images?.length??0)>0);
 if(printed.length!==1||printed[0].position!==sku.printPosition||
   printed[0].decoration_method!==method||
   printed[0].images?.length!==1||!printed[0].images?.[0]?.id||
   placeholders.some(x=>x!==printed[0]&&(x.images?.length??0)>0))
  throw Error("Supplier private quote has the wrong print layout.");
 const actualCost=costs[0].cost!;
 if(actualCost>sku.productionCostCents)
  throw Error("Current regular manufacturing cost exceeds approved cost.");
 const allInRetail=sku.itemPriceCents+sku.estimatedShippingCents;
 const contribution=paperGoodsContributionCents(allInRetail,actualCost,actualShipping);
 if(contribution<800)throw Error("Current shipping-inclusive price falls below $8 modeled contribution.");
 return {verified:true,sku:sku.variantId,manufacturingCostCents:actualCost,
  usShippingCents:actualShipping,modeledContributionCents:contribution};
}
