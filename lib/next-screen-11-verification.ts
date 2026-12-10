import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {getPrintifyConfig} from "./printify";
import {nextScreen11Sku} from "./next-screen-11-sale";
import {NEW_EIGHT_CANDIDATES} from "./new-eight-candidates";
const PREFIX="NOVÉA INTERNAL OWNER NEXT DO NOT PRINT — ";
const EIGHT_PREFIX="NOVÉA PRIVATE EIGHT COST DO NOT PRINT — ";
type Provider={id?:number;location?:{country?:string}};
type Variant={id:number;is_available?:boolean;placeholders?:Array<{
 position?:string;width?:number;height?:number;decoration_method?:string}>};
type Variants=Variant[]|{variants?:Variant[]};
type Template={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:Array<{id:number;cost?:number;
 is_enabled?:boolean;is_available?:boolean}>};
type ShopPage={data?:Template[];last_page?:number};
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
async function supplier<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/(?:catalog\/|shops\/)/.test(path)||path.includes(".."))
  throw new Error("Unsupported supplier verification path");
 const response=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(13000)
 });
 if(!response.ok)throw new Error("Current Printify configuration unavailable.");
 return response.json() as Promise<T>;
}
/** Read-only checkout guard, verifying:
 * - exact fixed supplier is at a US address (NOT factory certification)
 * - correct SKU and all print positions + decoration method match
 * - actual hidden DO NOT PRINT template cost is within owner allowance
 * - verified exact SKU economy US shipping <= owner allowance
 * - >= $5 modeled contribution after fees
 * No customer payment, supplier product, order or manufacture created.
 */
export async function verifyNextScreen11Sku(sku:ApprovedMerchSku){
 const expected=nextScreen11Sku(sku.variantId);
 if(!expected||expected.title!==sku.title||
  expected.blueprintId!==sku.blueprintId||expected.providerId!==sku.providerId||
  expected.printWidth!==sku.printWidth||expected.printHeight!==sku.printHeight||
  expected.itemPriceCents!==sku.itemPriceCents)
   throw new Error("Product is not in the fixed-provider retail allowlist.");
 const places=sku.printPositions??[sku.printPosition];
 if(!places.length||places.length>8||!sku.decorationMethod)
   throw new Error("Approved artwork placement is missing.");
 const {shopId,token}=getPrintifyConfig();
 const base="/catalog/blueprints/"+sku.blueprintId+
  "/print_providers/"+sku.providerId;
 const [provider,variantsResponse,rates]=await Promise.all([
  supplier<Provider>("/v1/catalog/print_providers/"+sku.providerId+".json",token),
  supplier<Variants>("/v1"+base+"/variants.json",token),
  supplier<Rates>("/v2"+base+"/shipping/"+sku.shippingMethod+".json",token)
 ]);
 if(provider.id!==sku.providerId||provider.location?.country!=="US")
   throw new Error("Fixed U.S.-address print provider could not be confirmed.");
 const offered=Array.isArray(variantsResponse)?variantsResponse:
  Array.isArray(variantsResponse.variants)?variantsResponse.variants:[];
 const selection=offered.filter(v=>v.id===sku.variantId&&v.is_available!==false);
 if(selection.length!==1)throw new Error("Printify variant is no longer available.");
 const declared=selection[0].placeholders??[];
 if(declared.length!==places.length||
   !places.every(pos=>declared.some(p=>p.position===pos&&
     p.width===sku.printWidth&&p.height===sku.printHeight&&
     p.decoration_method===sku.decorationMethod)))
    throw new Error("Full print-area layout or decoration method changed.");
 const shipping=(rates.data??[]).filter(v=>v.attributes?.variantId===sku.variantId&&
  v.attributes?.shippingType===sku.shippingMethod&&
  v.attributes?.country?.code==="US"&&
  v.attributes?.shippingCost?.firstItem?.currency==="USD")
  .map(v=>v.attributes?.shippingCost?.firstItem?.amount)
  .filter((v):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0);
 if(!shipping.length||Math.max(...shipping)>sku.estimatedShippingCents)
  throw new Error("Current exact U.S. supplier delivery cost exceeds approval.");
 const isEight=NEW_EIGHT_CANDIDATES.some(c=>c.variantId===sku.variantId&&
   c.blueprintId===sku.blueprintId&&c.providerId===sku.providerId&&
   c.title===sku.title);
 const title=(isEight?EIGHT_PREFIX:PREFIX)+sku.title+" — "+
   sku.blueprintId+"-"+sku.providerId;
 let pages=0;const records:Template[]=[];
 for(let page=1;page<=25;page++){
  const data=await supplier<ShopPage>(
   "/v1/shops/"+shopId+"/products.json?page="+page+"&limit=50",token);
  if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page)||
   (data.last_page??0)<1)
    throw new Error("Hidden supplier cost records are unavailable.");
  records.push(...data.data.filter(p=>p.title===title));
  pages++;
  if(page>=data.last_page!)break;
  if(page===25)throw new Error("Supplier shop exceeds inventory audit cap.");
 }
 if(records.length!==1)throw new Error("Exact supplier cost record missing or duplicated.");
 const record=records[0];
 if(!record.id||record.visible!==false||
   record.blueprint_id!==sku.blueprintId||
   record.print_provider_id!==sku.providerId||
   !Array.isArray(record.variants))
   throw new Error("Hidden supplier record identity did not match.");
 // Printify returns an exact manufacturing cost for every listed option,
 // including options that were disabled in the INTERNAL cost-only template.
 // The customer order creates its OWN hidden personalized product with the
 // selected variant enabled. Accept these ten specifically audited SKUs only;
 // still verify current catalog availability, location, print layout,
 // exact variant cost, US shipping, and the minimum contribution on every sale.
 const priceAuditedWrappingIds=new Set<number>([82083,91972,91973,91970,91971,102988,102989,102990,102991,102992]);
 const costs=record.variants.filter(v=>v.id===sku.variantId&&
  (v.is_enabled===true||(v.is_enabled===false&&priceAuditedWrappingIds.has(sku.variantId)))&&
  v.is_available!==false&&
  Number.isSafeInteger(v.cost)&&typeof v.cost==="number"&&v.cost>0);
 if(costs.length!==1||costs[0].cost!>sku.productionCostCents)
   throw new Error("Actual Printify manufacturing cost changed.");
 const total=sku.itemPriceCents+sku.estimatedShippingCents;
 const fee=Math.ceil(total*.029)+30;
 const cost=costs[0].cost!;
 if(total-cost-sku.estimatedShippingCents-fee<500)
   throw new Error("Current cost leaves insufficient approved contribution.");
 return {verified:true,providerReturnAddressCountry:"US",
  inspectedPages:pages,variantId:sku.variantId,
  productionCostCents:cost,usShippingCents:Math.max(...shipping)};
}
