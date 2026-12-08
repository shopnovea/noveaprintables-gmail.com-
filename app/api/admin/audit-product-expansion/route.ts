import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PRODUCT_EXPANSION_PREVIEWS } from "../../../../lib/product-expansion-previews";
import { OWNER_SELECTED_SCREENSHOT_PRODUCTS } from "../../../../lib/owner-selected-screenshot-products";
import { getPrintifyConfig } from "../../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
type Provider={id:number;title:string;country?:string;location?:{country?:string}};
type Blueprint={id:number;title?:string};
type Variant={id:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number}>};
type VariantResponse=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type LegacyShipping={profiles?:Array<{variant_ids?:number[];countries?:string[];
  first_item?:{currency?:string;cost?:number}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
  country?:{code?:string};
  shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;

async function authorized(request:Request){
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!email||!url||!anon||!token)return false;
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&
   user.email?.trim().toLowerCase()===email;
}
async function supplier<T>(path:string):Promise<T>{
 if(!/^\/v[12]\/catalog\//.test(path)||path.includes(".."))
   throw new Error("Unsupported Printify catalog path");
 const {token}=getPrintifyConfig();
 const r=await fetch("https://api.printify.com"+path,{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(11000)
 });
 if(!r.ok)throw new Error("Printify catalog HTTP "+r.status);
 return r.json() as Promise<T>;
}
function area(v:Variant){
 return v.placeholders?.find(a=>a.position&&/^[a-z_]+$/.test(a.position)&&
   Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&
   (a.width??0)>=100&&(a.height??0)>=100);
}
async function providerReport(blueprintId:number,provider:Provider){
 const path="/catalog/blueprints/"+blueprintId+"/print_providers/"+provider.id;
 const [raw,methods,detail]=await Promise.all([
   supplier<VariantResponse>("/v1"+path+"/variants.json"),
   supplier<Methods>("/v2"+path+"/shipping.json"),
   supplier<Provider>("/v1"+path+".json")
 ]);
 const variants=(Array.isArray(raw)?raw:raw.variants??[])
   .filter(v=>Number.isSafeInteger(v.id)&&v.id>0&&v.is_available!==false&&!!area(v));
 const allowed=new Set((methods.data??[]).map(m=>m.attributes?.name));
 const usRates=new Map<number,{method:"economy"|"standard";cents:number}>();
 let shippingRateSource="v2 per-SKU";
 for(const method of (["economy","standard"] as const)){
   if(!allowed.has(method))continue;
   const data=await supplier<Rates>("/v2"+path+"/shipping/"+method+".json");
   for(const row of data.data??[]){
     const r=row.attributes,cost=r?.shippingCost?.firstItem;
     if(r?.shippingType!==method||r.country?.code!=="US"||
       cost?.currency!=="USD"||!Number.isSafeInteger(cost.amount)||
       (cost.amount??-1)<0||!Number.isSafeInteger(r.variantId))continue;
     const id=r.variantId!,prior=usRates.get(id);
     if(!prior||(method==="economy"&&prior.method==="standard"))
       usRates.set(id,{method,cents:cost.amount!});
     else if(prior.method===method&&cost.amount!>prior.cents)
       usRates.set(id,{method,cents:cost.amount!});
   }
 }
 // Some blueprint/provider combinations have only the older V1 shipping
 // profile, even when V2 economy/standard produces no matching US rows.
 // V1 is explicitly a provisional supplier candidate and is not a checkout quote.
 if(usRates.size===0){
   try{
     const legacy=await supplier<LegacyShipping>("/v1"+path+"/shipping.json");
     for(const profile of legacy.profiles??[]){
       const amount=profile.first_item?.cost;
       if(!profile.countries?.includes("US")||
         profile.first_item?.currency!=="USD"||
         !Number.isSafeInteger(amount)||(amount??-1)<0)continue;
       for(const id of profile.variant_ids??[]){
         const before=usRates.get(id);
         if(!before||amount!>before.cents)
           usRates.set(id,{method:"standard",cents:amount!});
       }
     }
     if(usRates.size>0)shippingRateSource="v1 provisional US profile";
   }catch{/* No verified legacy shipping; leave the candidate blocked. */}
 }
 const eligible=variants.filter(v=>usRates.has(v.id));
 const returnCountry=detail.location?.country??detail.country??null;
 return {providerId:provider.id,provider:detail.title||provider.title,
   providerReturnAddressCountry:returnCountry,
   isPrintifyChoice:provider.id===99,
   shippingRateSource,
   printableVariants:variants.length,usShippableVariants:eligible.length,
   samples:eligible.slice(0,4).map(v=>{
     const a=area(v)!,shipping=usRates.get(v.id)!;
     return {variantId:v.id,option:v.title??"Supplier option",
       position:a.position,width:a.width,height:a.height,
       shippingMethod:shipping.method,usShippingCents:shipping.cents,
       productionCostCents:null,retailPriceCents:null};
   })};
}
export async function GET(request:Request){
 if(!(await authorized(request)))return NextResponse.json({
   error:"Owner sign-in required."},{status:403,headers});
 const query=new URL(request.url).searchParams;
 const scope=query.get("scope")==="owner"?"owner":"expansion";
 const selected=scope==="owner"?OWNER_SELECTED_SCREENSHOT_PRODUCTS:PRODUCT_EXPANSION_PREVIEWS;
 const offset=Number(query.get("offset")??0);
 if(!Number.isSafeInteger(offset)||offset<0||
   offset>=selected.length||offset%2!==0)
   return NextResponse.json({error:"Invalid batch."},{status:400,headers});
 const items=selected.slice(offset,offset+2);
 const results=[];
 for(const item of items){
   if(!Number.isSafeInteger(item.blueprintId)||!item.blueprintId){
     results.push({title:item.title,category:item.category,blueprintId:null,
       readyForPricing:false,candidates:[],approvedVariants:0,checkoutEnabled:false,
       error:"Exact supplier blueprint needs matching to the selected catalog item."});
     continue;
   }
   try{
     const [bp,providers]=await Promise.all([
       supplier<Blueprint>("/v1/catalog/blueprints/"+item.blueprintId+".json"),
       supplier<Provider[]>("/v1/catalog/blueprints/"+item.blueprintId+"/print_providers.json")
     ]);
     const matches=item.category==="Puzzles"?/puzzle/i:
       item.category==="Stickers"?/sticker|decal/i:
       item.category==="Tote Bags"?/tote|bag/i:
       item.category==="Magnets"?/magnet/i:
       item.category==="Gift Wrap & Packaging"?/gift|wrap|paper|ribbon|bag/i:
       item.category==="Phone Cases & Accessories"?/phone|wallet|stand|grip|display/i:
       item.category==="Accessories"?/opener|accessor/i:/.+/;
     if(bp.id!==item.blueprintId||!matches.test(bp.title??"")||
       !Array.isArray(providers)||!providers.length)throw new Error("Blueprint or supplier mismatch.");
     const scanned=await Promise.allSettled(providers.slice(0,3)
       .map(p=>providerReport(item.blueprintId,p)));
     const candidates=scanned.flatMap(x=>x.status==="fulfilled"?[x.value]:[])
       .sort((a,b)=>b.usShippableVariants-a.usShippableVariants);
     results.push({title:item.title,blueprintId:item.blueprintId,
       category:item.category,supplierTitle:bp.title,
       totalProviders:providers.length,providersChecked:scanned.length,
       candidates,readyForPricing:candidates.some(x=>x.usShippableVariants>0),
       approvedVariants:0,checkoutEnabled:false});
   }catch(e){
     results.push({title:item.title,blueprintId:item.blueprintId,
       category:item.category,readyForPricing:false,
       candidates:[],approvedVariants:0,checkoutEnabled:false,
       error:e instanceof Error?e.message:"Supplier lookup unavailable"});
   }
 }
 return NextResponse.json({
   readOnly:true,scope,offset,processed:items.length,total:selected.length,
   nextOffset:offset+items.length<selected.length?
     offset+items.length:null,results,
   missingToApprove:["Verify U.S. manufacturing origin (a return address alone does not prove manufacturing location)",
     "Verify actual per-variant production cost using a hidden supplier template",
     "Verify print-area and customer editor",
     "Approve .99 retail price covering basic shipping, fees and margin",
     "Register exact SKU in checkout and fulfillment allowlists"],
   note:"Read-only catalog audit. Does not create orders, products, payments, prints, or price approvals."
 },{headers});
}
