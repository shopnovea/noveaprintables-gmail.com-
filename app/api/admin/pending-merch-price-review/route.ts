import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../../lib/pending-merch-price-review";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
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
 id?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id?:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>;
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
function layoutMatches(p:ShopProduct,id:number,area:Area){
 const groups=(p.print_areas??[]).filter(g=>g.variant_ids?.includes(id));
 if(groups.length!==1||!groups[0].placeholders?.length)return false;
 const parts=groups[0].placeholders!;
 if(parts.some(x=>!x.position||!x.decoration_method||!Array.isArray(x.images)))
   return false;
 const exact=parts.filter(x=>x.position===area.position&&
   x.decoration_method===area.decoration_method);
 return exact.length===1&&exact[0].images?.length===1&&
   !!exact[0].images?.[0]?.id&&
   parts.every(x=>x===exact[0]||x.images?.length===0);
}
function seasonalSurchargeCents(){
 // Printify's published US-order holiday surcharge: Oct 15, 2026–Jan 17, 2027.
 // This is a conservative separate pricing buffer, not a quoted V2 SKU rate.
 const now=Date.now();
 return now>=Date.UTC(2026,9,15)&&now<Date.UTC(2027,0,18)?40:0;
}
function minimumRetail(cost:number,shipping:number,surcharge:number){
 for(let dollars=1;dollars<=200;dollars++){
   const retail=dollars*100-1;
   const processingFee=Math.ceil(retail*.029)+30;
   const contribution=retail-cost-shipping-surcharge-processingFee;
   if(contribution>=500)return {retailCents:retail,
     estimatedCardFeeCents:processingFee,contributionCents:contribution};
 }
 return null;
}
async function shopInventory(shopId:string,token:string){
 const all:ShopProduct[]=[];
 for(let page=1;page<=20;page++){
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
 if(!summaries.length)return {cost:null,reason:"No cost-bearing shop product for exact supplier and option."};
 if(summaries.length>8)return {cost:null,reason:"Too many cost-bearing shop records to verify safely."};
 const costs=new Set<number>();
 for(const p of summaries){
   if(!p.id||!/^[A-Za-z0-9_-]+$/.test(p.id))
     return {cost:null,reason:"Supplier shop product identity invalid."};
   const full=await printify<ShopProduct>("https://api.printify.com/v1/shops/"+
     shopId+"/products/"+p.id+".json",token);
   if(full.blueprint_id!==blueprintId||full.print_provider_id!==providerId||
      !layoutMatches(full,variantId,area))continue;
   const v=full.variants?.find(v=>v.id===variantId&&v.is_enabled===true&&
     v.is_available!==false);
   if(v&&Number.isSafeInteger(v.cost)&&(v.cost??0)>0)costs.add(v.cost!);
 }
 if(costs.size!==1)return {cost:null,reason:costs.size>1?
   "Conflicting exact shop manufacturing costs.":"Print placement/method or exact manufacturing cost missing."};
 return {cost:[...costs][0],reason:"Exact cost-bearing shop record and print placement matched."};
}
async function rateForVariant(token:string,base:string,methods:Set<string>,id:number){
 for(const method of ["economy","standard"] as const){
   if(!methods.has(method))continue;
   try{
     const rates=await printify<Rates>("https://api.printify.com/v2"+base+
       "/shipping/"+method+".json",token);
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
 const variants=Array.isArray(variantsData)?variantsData:(variantsData.variants??[]);
 const printable=variants.filter(v=>Number.isSafeInteger(v.id)&&v.is_available!==false&&
   selectedArea(v,clothing)!==null);
 const prioritized=printable.sort((a,b)=>{
   const score=(v:Variant)=>{
     const s=(v.title??"").toLowerCase();
     return (v.id===item.preferredVariantId?100:0)+
       (/black|white/.test(s)?10:0)+
       (/(?:^|\s|\/)s(?:$|\s|\/)/i.test(s)?5:0);
   };
   return score(b)-score(a)||(a.id??0)-(b.id??0);
 }).slice(0,4);
 if(!prioritized.length)return {providerId,providerName:provider.title??"Supplier",
   status:"HOLD_NO_PRINTABLE_VARIANT"};
 const methods=new Set((methodsData.data??[]).map(row=>row.attributes?.name).filter(
   (v):v is string=>typeof v==="string"));
 const results=[];
 for(const v of prioritized){
   const shipping=await rateForVariant(token,base,methods,v.id!);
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
export async function GET(request:Request){
 if(!(await isOwner(request)))return json({error:"Verified NOVÉA owner sign-in required."},403);
 const raw=new URL(request.url).searchParams.get("index")??"";
 if(!/^(0|[1-9][0-9]?)$/.test(raw))return json({error:"Select a valid review index."},400);
 const index=Number(raw),item=PENDING_MERCH_PRICE_REVIEW[index];
 if(!item)return json({error:"Unknown supplier review style."},404);
 try{
   const {token,shopId}=getPrintifyConfig();
   const [blueprint,providers,inventory]=await Promise.all([
     printify<Blueprint>("https://api.printify.com/v1/catalog/blueprints/"+
       item.blueprintId+".json",token),
     printify<Provider[]>("https://api.printify.com/v1/catalog/blueprints/"+
       item.blueprintId+"/print_providers.json",token),
     shopInventory(String(shopId),token),
   ]);
   if(blueprint.id!==item.blueprintId||!Array.isArray(providers))
     return json({error:"Supplier blueprint or provider list changed."},409);
   const selected=item.preferredProviderId?
     providers.filter(p=>p.id===item.preferredProviderId):
     providers.filter(p=>p.id!==99&&Number.isSafeInteger(p.id)).slice(0,5);
   if(!selected.length)return json({readOnly:true,ownerOnly:true,index,...item,
     status:"HOLD_NO_FIXED_SUPPLIER",proposals:[],checkoutActivated:false});
   const checked=await Promise.allSettled(selected.map(p=>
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
     printifyCatalogTitle:blueprint.title??null,providersReviewed,
     recommendedProposal:proposals[0]??null,
     customerRetailApproved:false,checkoutActivated:false,ordersCreated:false,
     paymentCreated:false,manufacturingEnabled:false,
     pricingMethod:"Lowest $X.99 retail with exact shop-manufacturing cost, highest U.S. basic shipping zone, 40-cent seasonal allowance if applicable, illustrative 2.9% + $0.30 fee, and at least $5 contribution.",
     note:"A U.S.-addressed supplier is not proof of a U.S. factory. Quoted proposal is not a sale approval; active seller listing, validated artwork and fresh provider checks are still required. No cost is inferred from public starting prices.",
   });
 }catch(error){
   return json({readOnly:true,ownerOnly:true,index,...item,
     status:"HOLD_AUDIT_UNAVAILABLE",
     error:error instanceof Error?error.message.slice(0,160):"Supplier research unavailable.",
     checkoutActivated:false,ordersCreated:false},503);
 }
}
