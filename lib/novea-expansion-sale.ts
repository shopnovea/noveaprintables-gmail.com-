import "server-only";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";

type Sample={
  variantId:number;option:string;manufacturingCostCents:number;
  basicUSShippingCents:number;proposedRetailCents:number;
  modeledContributionCents:number;
  basicShippingMethod?:"economy"|"standard"|null;
  printPosition?:string|null;printWidth?:number|null;printHeight?:number|null;
  decorationMethod?:string|null
};
type Review={blueprintId:number;title:string;providerId:number;providerName:string;
 status:string;hiddenCostRecordId?:string|null;samples:Sample[]};
type Style={blueprintId:number;title:string;category:string;brand:string;image:string};
type Snapshot={kind:string;checkoutApproved:false;
 items:Style[];priceReviews:Record<string,Review>};
const PRICE_PATH="internal/owner-pricing/expansion-288.json";
const COST_PREFIX="NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
let cached:{until:number;result:Snapshot|null}|null=null;
async function snapshot():Promise<Snapshot|null>{
  if(cached&&Date.now()<cached.until)return cached.result;
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return null;
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.storage.from("novea-private-pricing").download(PRICE_PATH);
  if(error||!data){
    // The owner may have 280+ existing unpublished Printify cost records
    // before their private browser audit has been synchronized.
    const recovered=await db.storage.from("novea-private-pricing")
      .download("internal/owner-pricing/auto-recovered-288.json");
    if(recovered.error||!recovered.data){cached={until:Date.now()+12000,result:null};return null;}
    try{
      const value=JSON.parse(await recovered.data.text()) as Snapshot;
      if(value.kind!=="NOVEA_AUTO_RECOVERED_EXACT_COST"||
         value.checkoutApproved!==false||!Array.isArray(value.items)||
         !value.items.length||!value.priceReviews)
        throw Error("Invalid recovered supplier data");
      cached={until:Date.now()+25000,result:value};
      return value;
    }catch{cached={until:Date.now()+12000,result:null};return null;}
  }
  try{
    const value=JSON.parse(await data.text()) as Snapshot;
    if(value.kind!=="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"||
      value.checkoutApproved!==false||!Array.isArray(value.items)||
      value.items.length!==288||!value.priceReviews)
      throw Error("Invalid owner supplier snapshot");
    cached={until:Date.now()+25000,result:value};
    return value;
  }catch{
    cached={until:Date.now()+12000,result:null};return null;
  }
}
function cents(v:unknown,min=0):v is number{
  return typeof v==="number"&&Number.isSafeInteger(v)&&v>=min&&v<=5000000;
}
function matching(s:Snapshot,variantId:number){
  const hits=s.items.flatMap(item=>{
    const q=s.priceReviews[String(item.blueprintId)];
    if(!q||q.status!=="PRICE_PROPOSAL_READY"||q.blueprintId!==item.blueprintId||
       !Number.isSafeInteger(q.providerId)||q.providerId<1||
       !q.hiddenCostRecordId||!/^\w{12,64}$/.test(q.hiddenCostRecordId)||
       !Array.isArray(q.samples))return [];
    return q.samples.filter(v=>v.variantId===variantId).map(sample=>({item,q,sample}));
  });
  // Do not map the same Printify variant into two style/provider records.
  return hits.length===1?hits[0]:null;
}
async function supplier<T>(path:string):Promise<T>{
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(15000)
  });
  if(!response.ok)throw Error("Live Printify supplier status unavailable.");
  return await response.json() as T;
}
type ShopProduct={id?:string;title?:string;visible?:boolean;
 blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>};
type CatalogVariant={id:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number;decoration_method?:string}>};
type Rate={attributes?:{variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}};
async function currentVendorPrice(
  bp:number,provider:number,variantId:number,method:"economy"|"standard"){
  const result=await supplier<{data?:Rate[]}>(`/v2/catalog/blueprints/${bp}/print_providers/${provider}/shipping/${method}.json`);
  const rates=(result.data??[]).filter(r=>
    r.attributes?.variantId===variantId&&
    r.attributes?.country?.code==="US"&&
    r.attributes?.shippingCost?.firstItem?.currency==="USD"&&
    cents(r.attributes?.shippingCost?.firstItem?.amount));
  if(!rates.length)throw Error("No exact U.S. shipping price for this variant.");
  return Math.max(...rates.map(r=>r.attributes!.shippingCost!.firstItem!.amount!));
}
export async function resolveExpansionSku(variantId:number):Promise<ApprovedMerchSku|null>{
  if(!Number.isSafeInteger(variantId)||variantId<=0)return null;
  const snap=await snapshot();if(!snap)return null;
  const row=matching(snap,variantId);
  if(!row)return null;
  const {item,q,sample}=row;
  if(!cents(sample.manufacturingCostCents,1)||
     !cents(sample.basicUSShippingCents)||
     !cents(sample.proposedRetailCents,1)||
     sample.proposedRetailCents%100!==99)return null;
  const method=sample.basicShippingMethod;
  if(method!=="economy"&&method!=="standard")return null;
  await requireUSPrintifyProvider(q.providerId);
  const {shopId}=getPrintifyConfig();
  const [record,variantList,shipping]=await Promise.all([
    supplier<ShopProduct>(`/v1/shops/${shopId}/products/${q.hiddenCostRecordId}.json`),
    supplier<CatalogVariant[]|{variants?:CatalogVariant[]}>(`/v1/catalog/blueprints/${item.blueprintId}/print_providers/${q.providerId}/variants.json`),
    currentVendorPrice(item.blueprintId,q.providerId,variantId,method)
  ]);
  if(record.id!==q.hiddenCostRecordId||record.visible!==false||
     !record.title?.startsWith(COST_PREFIX+item.blueprintId+"-"+q.providerId+" — ")||
     record.blueprint_id!==item.blueprintId||record.print_provider_id!==q.providerId)
    return null;
  const fromShop=record.variants?.filter(v=>v.id===variantId&&
    v.is_enabled===true&&v.is_available!==false&&cents(v.cost,1))??[];
  if(fromShop.length!==1)return null;
  const currentCost=fromShop[0].cost!;
  const list=Array.isArray(variantList)?variantList:variantList.variants??[];
  const candidates=list.filter(v=>v.id===variantId&&v.is_available!==false);
  if(candidates.length!==1)return null;
  const placeholders=candidates[0].placeholders??[];
  const valid=placeholders.filter(a=>typeof a.position==="string"&&
    /^[a-z_]+$/.test(a.position)&&cents(a.width,100)&&cents(a.height,100));
  if(valid.length<1||valid.length>4)return null;
  const first=valid[0];
  // One customer artwork can fill all surfaces only if every printable area
  // has the same pixel dimensions. Otherwise hold this complex style.
  if(valid.some(v=>v.width!==first.width||v.height!==first.height))return null;
  if(sample.printWidth&&sample.printWidth!==first.width)return null;
  if(sample.printHeight&&sample.printHeight!==first.height)return null;
  if(sample.printPosition&&
     !valid.some(v=>v.position===sample.printPosition))return null;
  // Price must stay FIXED. A changed provider rate or higher shop cost
  // never silently changes the amount shown to the buyer.
  if(shipping!==sample.basicUSShippingCents)return null;
  const fee=Math.ceil(sample.proposedRetailCents*.029)+30;
  const contribution=sample.proposedRetailCents-currentCost-shipping-fee-100;
  if(contribution<500)return null;
  const itemPrice=sample.proposedRetailCents-shipping;
  if(itemPrice<100)return null;
  return{
    title:item.title,variantId,option:sample.option,
    blueprintId:item.blueprintId,providerId:q.providerId,
    providerName:q.providerName||"Verified U.S. supplier",
    printPosition:first.position!,printWidth:first.width!,printHeight:first.height!,
    ...(valid.length>1?{printPositions:valid.map(v=>v.position!)}:{}),
    ...(first.decoration_method?{decorationMethod:first.decoration_method}:{}),
    itemPriceCents:itemPrice,productionCostCents:currentCost,
    shippingMethod:method,estimatedShippingCents:shipping,
    modeledContributionCents:contribution
  };
}
export async function expansionStyleMinimumBase(title:string):Promise<number|null>{
  const snap=await snapshot();if(!snap)return null;
  const items=snap.items.filter(x=>x.title===title);
  if(items.length!==1)return null;
  const q=snap.priceReviews[String(items[0].blueprintId)];
  if(q?.status!=="PRICE_PROPOSAL_READY"||!Array.isArray(q.samples)||
     !q.hiddenCostRecordId)return null;
  const values=q.samples.filter(x=>cents(x.proposedRetailCents,1)&&
    cents(x.basicUSShippingCents)).map(x=>x.proposedRetailCents-x.basicUSShippingCents);
  if(!values.length)return null;
  return Math.min(...values);
}
export type ExpansionEditorOption={
 variantId:number;option:string;priceCents:number;
 width:number;height:number;position:string;decorationMethod:string;
 title:string;image:string
};
/** Only current printable, fully priced, U.S.-based variants get editor links.
 * This is a public read projection, not the hidden manufacturing costs.
 */
export async function expansionEditorOptions(blueprintId:number):Promise<ExpansionEditorOption[]>{
  const snap=await snapshot();if(!snap)return [];
  const items=snap.items.filter(x=>x.blueprintId===blueprintId);
  if(items.length!==1)return [];
  const item=items[0],q=snap.priceReviews[String(blueprintId)];
  if(q?.status!=="PRICE_PROPOSAL_READY"||!q.hiddenCostRecordId||
     !Array.isArray(q.samples)||!q.samples.length)return [];
  await requireUSPrintifyProvider(q.providerId);
  const catalog=await supplier<CatalogVariant[]|{variants?:CatalogVariant[]}>(`/v1/catalog/blueprints/${blueprintId}/print_providers/${q.providerId}/variants.json`);
  const variants=Array.isArray(catalog)?catalog:catalog.variants??[];
  return q.samples.flatMap(s=>{
    const v=variants.filter(x=>x.id===s.variantId&&x.is_available!==false);
    if(v.length!==1||!cents(s.proposedRetailCents,1))return [];
    const positions=v[0].placeholders?.filter(x=>x.position&&
      /^[a-z_]+$/.test(x.position)&&cents(x.width,100)&&cents(x.height,100))??[];
    const first=positions[0];
    if(!first||positions.length>4||positions.some(p=>
      p.width!==first.width||p.height!==first.height))return [];
    if(s.basicShippingMethod!=="standard"&&s.basicShippingMethod!=="economy")return [];
    return[{variantId:s.variantId,option:s.option,
      priceCents:s.proposedRetailCents,width:first.width!,
      height:first.height!,position:first.position!,
      decorationMethod:first.decoration_method??"",title:item.title,
      image:item.image.startsWith("https://images.printify.com/")?item.image:""}];
  });
}
