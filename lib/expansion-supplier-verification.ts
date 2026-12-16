import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import { getPrintifyConfig,printifyRequest } from "./printify";
import { expansionSaleSku } from "./expansion-sale";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";
const PREFIX="NOVÉA INTERNAL EXPANSION DO NOT PRINT — ";
type Provider={id?:number;location?:{country?:string}};
type Variant={id:number;is_available?:boolean;placeholders?:Array<{position?:string;width?:number;height?:number}>};
type Variants=Variant[]|{variants?:Variant[]};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:Array<{id:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>};
type ShopPage={data?:ShopProduct[];last_page?:number};
type Rates={data?:Array<{attributes?:{
 shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}
}}>} ;
async function v2<T>(path:string,token:string):Promise<T>{
 const response=await fetch("https://api.printify.com/v2"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(15000)
 });
 if(!response.ok)throw new Error("Supplier US shipping lookup unavailable.");
 return response.json() as Promise<T>;
}
/** Fail closed if the supplier is not listed at a US location.
 * A US destination rate alone is not proof of domestic production.
 */
export async function verifyExpansionSupplierSku(sku:ApprovedMerchSku){
 const known=expansionSaleSku(sku.variantId);
 if(!known||known.title!==sku.title||known.providerId!==sku.providerId||
    known.blueprintId!==sku.blueprintId)
  throw new Error("Product not in approved expansion allowlist.");
 const {shopId,token}=getPrintifyConfig();
 const title=PREFIX+sku.title+" — "+sku.blueprintId+"-"+sku.providerId;
 const base="/catalog/blueprints/"+sku.blueprintId+
  "/print_providers/"+sku.providerId;
 const [provider,catalog,rates]=await Promise.all([
  printifyRequest<Provider>("/catalog/print_providers/"+sku.providerId+".json"),
  printifyRequest<Variants>(base+"/variants.json"),
  v2<Rates>(base+"/shipping/"+sku.shippingMethod+".json",token)
 ]);
 if(provider.id!==sku.providerId||provider.location?.country!=="US")
   throw new Error("Printing provider's US location is not confirmed.");
 const variants=Array.isArray(catalog)?catalog:catalog.variants??[];
 const matches=variants.filter(v=>v.id===sku.variantId);
 if(matches.length!==1||matches[0].is_available===false||
   !matches[0].placeholders?.some(p=>p.position===sku.printPosition&&
     p.width===sku.printWidth&&p.height===sku.printHeight))
   throw new Error("Supplier print dimensions or SKU availability changed.");
 const shipping=(rates.data??[]).filter(r=>
  r.attributes?.variantId===sku.variantId&&
  r.attributes?.shippingType===sku.shippingMethod&&
  r.attributes?.country?.code==="US"&&
  r.attributes?.shippingCost?.firstItem?.currency==="USD"
 ).map(r=>r.attributes?.shippingCost?.firstItem?.amount)
  .filter((x):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0);
 if(!shipping.length||Math.max(...shipping)>sku.estimatedShippingCents)
   throw new Error("Current US shipping exceeds approved allowance.");
 let found=0;const costs=new Set<number>();
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const list=await printifyRequest<ShopPage>("/shops/"+shopId+
   "/products.json?page="+page+"&limit=50");
  if(!Array.isArray(list.data)||!Number.isSafeInteger(list.last_page))
   throw new Error("Internal supplier cost record could not be checked.");
  for(const p of list.data){
   if(p.title!==title)continue;
   found++;
   if(!p.id||p.visible!==false||p.blueprint_id!==sku.blueprintId||
     p.print_provider_id!==sku.providerId||!Array.isArray(p.variants))
    throw new Error("Internal supplier cost record does not match.");
   for(const v of p.variants){
    if(v.id===sku.variantId&&v.is_enabled===true&&v.is_available!==false&&
      Number.isSafeInteger(v.cost)&&typeof v.cost==="number"&&v.cost>0)
     costs.add(v.cost);
   }
  }
  if(page>=list.last_page)break;
  if(page===MAX_PRINTIFY_PAGES)throw new Error("Supplier templates exceed audit limit.");
 }
 if(found!==1||costs.size!==1||[...costs][0]>sku.productionCostCents)
   throw new Error("Exact supplier cost changed or record unavailable.");
 const fee=Math.ceil((sku.itemPriceCents+sku.estimatedShippingCents)*.029)+30;
 if(sku.itemPriceCents-sku.productionCostCents-fee<500)
  throw new Error("Supplier price margin requires review.");
 return {verified:true,providerId:sku.providerId,providerCountry:"US" as const,
  costCents:[...costs][0],shippingCents:Math.max(...shipping)};
}
