import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { PRODUCT_EXPANSION_PREVIEWS } from "../../../../lib/product-expansion-previews";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const MIN_CONTRIBUTION_CENTS=500;
const SEASONAL_ALLOWANCE_CENTS=100;

type ShopVariant={id:number;cost?:number;is_enabled?:boolean;is_available?:boolean};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:ShopVariant[]};
type ShopPage={data?:ShopProduct[];last_page?:number};
type SupplierVariant={id:number;is_available?:boolean;title?:string;
  placeholders?:Array<{position?:string;width?:number;height?:number}>};
type SupplierVariants=SupplierVariant[]|{variants?:SupplierVariant[]};
type Provider={id:number;title?:string;location?:{country?:string}};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Shipping={data?:Array<{attributes?:{
  shippingType?:string;variantId?:number;country?:{code?:string};
  shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;

async function owner(request:Request){
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!email||!url||!anon||!token)return false;
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===email;
}
async function get<T>(path:string):Promise<T>{
 if(!/^\/v[12]\/(catalog|shops)\//.test(path)||path.includes(".."))
   throw new Error("Unsupported supplier read-only path.");
 const {token}=getPrintifyConfig();
 const response=await fetch("https://api.printify.com"+path,{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(13000)
 });
 if(!response.ok)throw new Error("Supplier read failed (HTTP "+response.status+").");
 return response.json() as Promise<T>;
}
async function hiddenProducts(){
 const {shopId}=getPrintifyConfig();
 const matches:ShopProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const response=await get<ShopPage>("/v1/shops/"+shopId+
     "/products.json?page="+page+"&limit=50");
   if(!Array.isArray(response.data)||!Number.isSafeInteger(response.last_page)||
     response.last_page!<1)throw new Error("Printify shop inventory cannot be verified.");
   matches.push(...response.data.filter(p=>
     p.visible===false&&typeof p.title==="string"&&
     p.title.startsWith("NOVÉA INTERNAL")&&!!p.id&&
     Number.isSafeInteger(p.blueprint_id)&&
     Number.isSafeInteger(p.print_provider_id)&&Array.isArray(p.variants)));
   if(page>=response.last_page!)return matches;
 }
 throw new Error("Supplier shop inventory exceeds the review scan limit.");
}
function cheapest99(cost:number,shipping:number):number|null{
 if(!Number.isSafeInteger(cost)||cost<=0||
   !Number.isSafeInteger(shipping)||shipping<0)return null;
 for(let dollars=1;dollars<=299;dollars++){
   const price=dollars*100-1;
   // One-item contribution after production, basic US shipping and
   // illustrative 2.9% + 30-cent payment processing.
   const fees=Math.ceil(price*0.029)+30;
   if(price-cost-shipping-fees-SEASONAL_ALLOWANCE_CENTS>=MIN_CONTRIBUTION_CENTS)return price;
 }
 return null;
}
async function candidateQuote(p:ShopProduct,blueprintId:number){
 const providerId=p.print_provider_id!;
 if(providerId===99)return {providerId,status:"HOLD — Printify Choice cannot guarantee the actual US manufacturer"};
 const path="/catalog/blueprints/"+blueprintId+"/print_providers/"+providerId;
 const [provider,variantsResponse,methods]=await Promise.all([
   get<Provider>("/v1"+path+".json"),
   get<SupplierVariants>("/v1"+path+"/variants.json"),
   get<Methods>("/v2"+path+"/shipping.json")
 ]);
 // Provider location is a return address, not a promise of country of manufacture.
 const returnCountry=provider.location?.country??null;
 const originVerified=returnCountry==="US";
 // Return-country unknown does NOT invalidate actual shop cost and US delivery
 // rates. Show tentative price proposals but never approve checkout until
 // US manufacturing is independently verified.
 const variants=Array.isArray(variantsResponse)?variantsResponse:
   Array.isArray(variantsResponse.variants)?variantsResponse.variants:[];
 const offered=new Set((methods.data??[]).map(m=>m.attributes?.name));
 const quotes=new Map<number,{method:string;amount:number}>();
 for(const method of (["economy","standard"] as const)){
   if(!offered.has(method))continue;
   const rates=await get<Shipping>("/v2"+path+"/shipping/"+method+".json");
   for(const row of rates.data??[]){
     const rate=row.attributes,money=rate?.shippingCost?.firstItem;
     if(rate?.shippingType!==method||rate.country?.code!=="US"||
       money?.currency!=="USD"||!Number.isSafeInteger(money.amount)||
       (money.amount??-1)<0||!Number.isSafeInteger(rate.variantId))continue;
     const id=rate.variantId!,prior=quotes.get(id);
     if(!prior||method==="economy"&&prior.method==="standard")
       quotes.set(id,{method,amount:money.amount!});
     else if(prior.method===method&&money.amount!>prior.amount)
       quotes.set(id,{method,amount:money.amount!});
   }
 }
 const rows=[];
 for(const stock of p.variants??[]){
   if(stock.is_enabled!==true||stock.is_available===false||
     !Number.isSafeInteger(stock.cost)||(stock.cost??-1)<=0)continue;
   const exact=variants.filter(v=>v.id===stock.id&&v.is_available!==false);
   if(exact.length!==1)continue;
   const print=exact[0].placeholders?.find(a=>!!a.position&&
     /^[a-z_]+$/.test(a.position)&&Number.isSafeInteger(a.width)&&
     Number.isSafeInteger(a.height)&&(a.width??0)>=100&&(a.height??0)>=100);
   const shipping=quotes.get(stock.id);
   if(!print||!shipping)continue;
   const proposed=cheapest99(stock.cost!,shipping.amount);
   if(!proposed)continue;
   const fee=Math.ceil(proposed*0.029)+30;
   rows.push({variantId:stock.id,option:exact[0].title??"Supplier variant",
     printPosition:print.position,printWidth:print.width,printHeight:print.height,
     productionCostCents:stock.cost!,basicUSShippingCents:shipping.amount,
     shippingMethod:shipping.method,proposedRetailCents:proposed,
     estimatedProcessingFeeCents:fee,
     modeledContributionCents:proposed-stock.cost!-shipping.amount-fee-SEASONAL_ALLOWANCE_CENTS,
     checkoutApproved:false});
 }
 rows.sort((a,b)=>a.proposedRetailCents-b.proposedRetailCents||a.variantId-b.variantId);
 return {providerId,providerName:provider.title??"Verified provider",
   returnCountry,usReturnAddressVerified:originVerified,
   pricedVariants:rows.length,samples:rows.slice(0,5),
   status:rows.length?(originVerified?
     "RETAIL PROPOSALS ONLY — US manufacturing not independently verified":
     "PROVISIONAL .99 PRICES — US return address and manufacturing still unverified"):
     "HOLD — no exact cost, print area and US shipping match"};
}
export async function GET(request:Request){
 if(!(await owner(request)))return NextResponse.json(
   {error:"Verified store-owner authorization required."},{status:403,headers});
 const offset=Number(new URL(request.url).searchParams.get("offset")??0);
 if(!Number.isSafeInteger(offset)||offset<0||
   offset>=PRODUCT_EXPANSION_PREVIEWS.length||offset%2!==0)
   return NextResponse.json({error:"Invalid product batch."},{status:400,headers});
 let known:ShopProduct[];
 try{known=await hiddenProducts();}
 catch(error){return NextResponse.json({
   readOnly:true,offset,results:[],error:error instanceof Error?error.message:
     "Supplier product-cost scan failed.",unverifiedCosts:true
 },{status:503,headers});}
 const items=PRODUCT_EXPANSION_PREVIEWS.slice(offset,offset+2);
 const results=[];
 for(const item of items){
   const hidden=known.filter(p=>p.blueprint_id===item.blueprintId&&
     p.title?.startsWith("NOVÉA INTERNAL EXPANSION DO NOT PRINT — "+item.title+" — "));
   const costs=[];
   for(const product of hidden.slice(0,3)){
     try{costs.push(await candidateQuote(product,item.blueprintId));}
     catch(error){costs.push({providerId:product.print_provider_id,
       status:"HOLD — supplier pricing/shipping check failed: "+
         (error instanceof Error?error.message:"unknown")});}
   }
   results.push({
     title:item.title,category:item.category,blueprintId:item.blueprintId,
     hiddenCostRecords: hidden.length,
     candidateReports:costs,
     status:hidden.length===0?"HOLD — no exact hidden supplier cost record":
       costs.some(c=>"pricedVariants" in c&&typeof c.pricedVariants==="number"&&c.pricedVariants>0)?
         "PROPOSED .99 PRICES — OWNER APPROVAL REQUIRED":
         "HOLD — no fully validated cost and shipping proposal",
     approvedVariants:0,checkoutEnabled:false
   });
 }
 return NextResponse.json({
   readOnly:true,offset,processed:items.length,total:PRODUCT_EXPANSION_PREVIEWS.length,
   nextOffset:offset+items.length<PRODUCT_EXPANSION_PREVIEWS.length?
     offset+items.length:null,
   results,marginTargetCents:MIN_CONTRIBUTION_CENTS,
   seasonalAllowanceCents:SEASONAL_ALLOWANCE_CENTS,
   priceIncludesBasicUSShipping:true,
   pricingMethod:"Lowest .99 price with at least $5 modeled contribution after exact supplier cost, included basic US shipping, processing fees and $1 seasonal allowance.",
   assumptions:"Excludes applicable taxes, refunds, optional faster delivery and overhead beyond the $1 seasonal allowance. A US provider return address is not proof of factory origin.",
   missingBeforeSale:"Owner retail approval, actual US manufacturing confirmation, artwork/size previews, exact SKU checkout and manual fulfillment registration.",
   note:"Read-only supplier cost research: NO products created, changed, published or purchased, no Stripe sessions and no manufacturing."
 },{headers});
}
