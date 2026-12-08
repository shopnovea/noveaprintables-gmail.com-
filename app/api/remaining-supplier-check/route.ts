import {NextResponse} from "next/server";
import {OWNER_REMAINING_PRODUCTS} from "../../../lib/owner-remaining-products";
import {getPrintifyConfig} from "../../../lib/printify";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;

type Provider={id?:number;title?:string;location?:{country?:string};country?:string};
type Catalog={id?:number;title?:string};
type Item={id?:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number}>};
type Variants=Item[]|{variants?:Item[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
type Legacy={profiles?:Array<{countries?:string[];variant_ids?:number[];
 first_item?:{cost?:number;currency?:string}}>} ;
const fail=(error:string,status=503)=>NextResponse.json({error},{status,headers:{"Cache-Control":"no-store"}});
async function get<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/catalog\//.test(path)||path.includes(".."))
  throw new Error("Unsupported supplier catalog request.");
 const r=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(12000)
 });
 if(!r.ok)throw new Error("Catalog response HTTP "+r.status);
 return r.json() as Promise<T>;
}
async function review(blueprint:number,p:Provider,token:string){
 const id=p.id!;
 if(id===99)return {providerId:id,provider:p.title??"Printify Choice",
  providerCountry:null,status:"HOLD — Printify Choice does not guarantee a fixed US supplier",
  eligibleVariants:0,samples:[]};
 const prov=await get<Provider>("/v1/catalog/print_providers/"+id+".json",token);
 const country=prov.location?.country??prov.country??null;
 if(prov.id!==id||country!=="US")return {
  providerId:id,provider:prov.title??p.title??"Provider",providerCountry:country,
  status:"HOLD — supplier address is not in the US",eligibleVariants:0,samples:[]
 };
 const base="/catalog/blueprints/"+blueprint+"/print_providers/"+id;
 const [raw,methods]=await Promise.all([
  get<Variants>("/v1"+base+"/variants.json",token),
  get<Methods>("/v2"+base+"/shipping.json",token)
 ]);
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const accepted=variants.filter(v=>
  Number.isSafeInteger(v.id)&&v.is_available!==false&&
  v.placeholders?.length&&v.placeholders.length<=8&&
  v.placeholders.every(a=>a.position&&/^[a-z_]+$/.test(a.position)&&
   Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&
   (a.width??0)>=100&&(a.height??0)>=100));
 const allowed=new Set((methods.data??[]).map(a=>a.attributes?.name));
 const rateById=new Map<number,{shippingMethod:"economy"|"standard";shippingCents:number}>();
 for(const method of (["economy","standard"] as const)){
  if(!allowed.has(method))continue;
  try{
   const rates=await get<Rates>("/v2"+base+"/shipping/"+method+".json",token);
   const max=new Map<number,number>();
   for(const row of rates.data??[]){
    const a=row.attributes,c=a?.shippingCost?.firstItem;
    if(a?.shippingType!==method||a?.country?.code!=="US"||
      c?.currency!=="USD"||!Number.isSafeInteger(c.amount)||
      (c.amount??-1)<0||!Number.isSafeInteger(a.variantId))continue;
    max.set(a.variantId!,Math.max(max.get(a.variantId!)??0,c.amount!));
   }
   for(const [variantId,shippingCents] of max)
    if(!rateById.has(variantId))rateById.set(variantId,{shippingMethod:method,shippingCents});
  }catch{/* A method without a readable exact rate cannot approve a SKU. */}
 }
 const matches=accepted.filter(v=>rateById.has(v.id!));
 let provisionalUSShipping=false;
 if(matches.length===0){
  try{
   const legacy=await get<Legacy>("/v1"+base+"/shipping.json",token);
   provisionalUSShipping=!!legacy.profiles?.some(profile=>
    profile.countries?.includes("US")&&
    profile.first_item?.currency==="USD"&&
    Number.isSafeInteger(profile.first_item.cost)&&
    (profile.first_item.cost??-1)>=0);
  }catch{/* Legacy quotes are informational only. */}
 }
 return {
  providerId:id,provider:prov.title??p.title??"Provider",providerCountry:"US",
  status:matches.length?"US PROVIDER WITH EXACT V2 US RATES — cost not checked":
   accepted.length?"HOLD — no exact current V2 US shipping quote":
   "HOLD — no printable current variant",
  printableVariants:accepted.length,eligibleVariants:matches.length,
  provisionalUSShipping,
  samples:matches.slice(0,2).map(v=>({
    variantId:v.id,option:v.title,
    printAreas:v.placeholders?.map(a=>({position:a.position,width:a.width,height:a.height,decorationMethod:(a as typeof a & {decoration_method?:string}).decoration_method??null})),
    ...rateById.get(v.id!)!
  }))
 };
}
/** Narrow public supplier catalog research. Never returns the Printify token,
 * shop ID, hidden templates, costs or private customer information.
 * All inputs are fixed to nine owner-selected publicly listed blueprints.
 * This read-only route cannot register listings, accept payments or manufacture.
 */
export async function GET(request:Request){
 const indexText=new URL(request.url).searchParams.get("index");
 if(!indexText||!/^(0|[1-8])$/.test(indexText))return fail("Invalid catalog selection.",400);
 const item=OWNER_REMAINING_PRODUCTS[Number(indexText)];
 try{
  const {token}=getPrintifyConfig();
  const [catalog,providers]=await Promise.all([
   get<Catalog>("/v1/catalog/blueprints/"+item.blueprintId+".json",token),
   get<Provider[]>("/v1/catalog/blueprints/"+item.blueprintId+"/print_providers.json",token)
  ]);
  if(catalog.id!==item.blueprintId||!Array.isArray(providers))
   return fail("Supplier blueprint could not be matched.");
  const scan=await Promise.allSettled(providers.slice(0,14)
   .filter(p=>Number.isSafeInteger(p.id)&&p.id!>0)
   .map(p=>review(item.blueprintId,p,token)));
  const results=scan.map((r,i)=>r.status==="fulfilled"?r.value:
   {providerId:providers[i]?.id,status:"HOLD — supplier lookup unavailable",
    error:r.reason instanceof Error?r.reason.message.slice(0,80):"Unavailable"});
  return NextResponse.json({
   readOnly:true,title:item.title,blueprintId:item.blueprintId,
   supplierTitle:catalog.title,providersReported:providers.length,
   providersInspected:scan.length,
   candidates:results,readyForCostResearch:results.some(p=>
    "eligibleVariants" in p&&(p.eligibleVariants??0)>0),
   saleEnabled:false,
   note:"US supplier address and exact US shipping do not prove US factory manufacturing. No supplier cost or checkout approval."
  },{headers:{"Cache-Control":"public, s-maxage=300"}});
 }catch(e){
  return fail("Supplier lookup unavailable: "+(e instanceof Error?e.message.slice(0,100):"Unknown"));
 }
}
