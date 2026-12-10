import "server-only";
import {NextResponse} from "next/server";
import {EXTRA_OWNER_PREVIEWS} from "../../../lib/extra-owner-product-previews";
import {NEW_EIGHT_PRICE_REVIEW_TITLES} from "../../../lib/pending-merch-price-review";
import {getPrintifyConfig} from "../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
// Read-only public supplier discovery: no account identity, shop costs, private
// templates, credentials, payment, fulfillment or mutation are ever exposed.
const headers={"Cache-Control":"public, s-maxage=1800, stale-while-revalidate=3600"};
const fixed=NEW_EIGHT_PRICE_REVIEW_TITLES.map(title=>{
 const row=EXTRA_OWNER_PREVIEWS.find(p=>p.title===title);
 if(!row)throw new Error("Missing approved catalog research record");
 return row;
});
type Provider={id:number;title?:string;country?:string;location?:{country?:string}};
type Variant={id?:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number;decoration_method?:string}>};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers});
async function fromPrintify<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/catalog\/blueprints\/[0-9]+\//.test(path)&&
    !/^\/v1\/catalog\/print_providers\/[0-9]+\.json$/.test(path))
   throw new Error("Blocked endpoint");
 const response=await fetch("https://api.printify.com"+path,{
  method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(9000)
 });
 if(!response.ok)throw new Error("Catalog status "+response.status);
 return response.json() as Promise<T>;
}
export async function GET(request:Request){
 const value=new URL(request.url).searchParams.get("index")??"";
 if(!/^[0-7]$/.test(value))return json({error:"One of eight indexes required (0–7)."},400);
 const index=Number(value),item=fixed[index];
 try{
  const {token}=getPrintifyConfig();
  const base="/catalog/blueprints/"+item.blueprintId+"/print_providers";
  const all=await fromPrintify<Provider[]>("/v1"+base+".json",token);
  if(!Array.isArray(all))throw new Error("Provider response invalid");
  // All provider origins must be verified independently, never inferred
  // from the availability of shipping to U.S. consumers.
  const reports=await Promise.allSettled(all.filter(p=>p.id!==99).slice(0,8).map(async p=>{
    const detail=await fromPrintify<Provider>("/v1/catalog/print_providers/"+p.id+".json",token);
    const country=detail.location?.country??detail.country??null;
    if(country!=="US")return {name:detail.title??p.title??"Supplier",country,
      status:"HOLD_NOT_US_SUPPLIER",printable:0,usShippingMatched:0};
    const prefix="/catalog/blueprints/"+item.blueprintId+"/print_providers/"+p.id;
    const [variantsRaw,methods]=await Promise.all([
      fromPrintify<Variant[]|{variants?:Variant[]}>("/v1"+prefix+"/variants.json",token),
      fromPrintify<Methods>("/v2"+prefix+"/shipping.json",token)
    ]);
    const arr=Array.isArray(variantsRaw)?variantsRaw:variantsRaw.variants??[];
    const valid=arr.filter(v=>v.is_available!==false&&
      (v.placeholders??[]).some(a=>a.position&&a.decoration_method!=="embroidery"&&
        (a.width??0)>=100&&(a.height??0)>=100));
    const methodsFound=new Set((methods.data??[]).map(x=>x.attributes?.name));
    const rates=new Set<number>();
    for(const method of ["economy","standard"] as const){
      if(!methodsFound.has(method))continue;
      const rows=await fromPrintify<Rates>("/v2"+prefix+"/shipping/"+method+".json",token);
      for(const entry of rows.data??[]){
        const a=entry.attributes,c=a?.shippingCost?.firstItem;
        if(a?.shippingType===method&&a.country?.code==="US"&&c?.currency==="USD"&&
          Number.isSafeInteger(c.amount)&&(c.amount??-1)>=0&&
          Number.isSafeInteger(a.variantId))rates.add(a.variantId!);
      }
    }
    const count=valid.filter(v=>rates.has(v.id??-1)).length;
    return {name:detail.title??p.title??"Supplier",country,
      status:count>0?"US_ADDRESS_AND_US_SHIPPING_FOUND":"HOLD_NO_MATCHING_US_SHIPPING",
      printable:valid.length,usShippingMatched:count};
  }));
  const providers=reports.map((r,i)=>r.status==="fulfilled"?r.value:
    {name:"Supplier "+(i+1),status:"HOLD_SUPPLIER_API_ERROR",printable:0,usShippingMatched:0});
  const usable=providers.filter(x=>x.status==="US_ADDRESS_AND_US_SHIPPING_FOUND").length;
  return json({title:item.title,category:item.category,blueprintId:item.blueprintId,
    providersReviewed:providers.length,providers,providerCandidates:usable,
    status:usable?"REQUIRES_EXACT_COST_AND_EDITOR_APPROVAL":"HOLD_SUPPLIER",
    exactManufacturingCostsVerified:false,retailApproved:false,checkoutEnabled:false,
    note:"Country is provider address, not proof of manufacturing location. No orders, charges or shop changes."});
 }catch(error){
  return json({title:item.title,status:"HOLD_REVIEW_UNAVAILABLE",
   reason:error instanceof Error?error.message:"Catalog error",
   checkoutEnabled:false},503);
 }
}
