import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SPECIALTY_CATALOG } from "../../../../lib/specialty-catalog";
import { getPrintifyConfig } from "../../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = {"Cache-Control":"private, no-store"};

type Provider = {id:number; title:string};
type RawVariant = {
  id:number; title?:string; is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number}>;
};
type RawVariants = RawVariant[]|{variants?:RawVariant[]};
type MethodResponse = {data?:Array<{attributes?:{name?:string}}>} ;
type ShippingResponse = {data?:Array<{attributes?:{
  shippingType?:string; variantId?:number;country?:{code?:string};
  shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;

async function supplierGet<T>(path:string):Promise<T>{
  if(!/^\/v[12]\/catalog\//.test(path)||path.includes(".."))
    throw new Error("Unsupported supplier catalog path.");
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(11000)
  });
  if(!response.ok)throw new Error("Supplier catalog is unavailable (HTTP "+response.status+").");
  return response.json() as Promise<T>;
}
function variantsOf(v:RawVariants):RawVariant[]{
  return Array.isArray(v)?v:Array.isArray(v.variants)?v.variants:[];
}
function areas(v:RawVariant){
  return (v.placeholders??[]).filter(p=>
    !!p.position&&/^[a-z_]+$/.test(p.position)&&
    Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
    (p.width??0)>=100&&(p.height??0)>=100
  );
}

async function inspectProvider(blueprintId:number,p:Provider){
  const base="/catalog/blueprints/"+blueprintId+"/print_providers/"+p.id;
  const variants=variantsOf(await supplierGet<RawVariants>("/v1"+base+"/variants.json"))
    .filter(v=>v.is_available!==false&&Number.isSafeInteger(v.id)&&v.id>0&&areas(v).length>0);
  const ids=new Set(variants.map(v=>v.id));
  const shippingByVariant=new Map<number,{method:"economy"|"standard";cents:number}>();
  let rateNote="";
  try{
    const methods=await supplierGet<MethodResponse>("/v2"+base+"/shipping.json");
    const offered=new Set((methods.data??[]).map(d=>d.attributes?.name));
    for(const method of (["economy","standard"] as const)){
      if(!offered.has(method))continue;
      const data=await supplierGet<ShippingResponse>("/v2"+base+"/shipping/"+method+".json");
      for(const row of data.data??[]){
        const r=row.attributes,price=r?.shippingCost?.firstItem;
        if(r?.shippingType!==method||!ids.has(r.variantId??0)||
           r.country?.code!=="US"||price?.currency!=="USD"||
           !Number.isSafeInteger(price.amount)||price.amount!<0||price.amount!>100000)
          continue;
        const key=r.variantId!;
        const current=shippingByVariant.get(key);
        // Prefer the least expensive published delivery method but use the
        // highest US rate group for that exact method/variant.
        if(!current||method==="economy"&&current.method==="standard")
          shippingByVariant.set(key,{method,cents:price.amount!});
        else if(current.method===method&&price.amount!>current.cents)
          shippingByVariant.set(key,{method,cents:price.amount!});
      }
    }
  }catch{
    rateNote="US shipping could not be verified from the supplier.";
  }
  const eligible=variants.filter(v=>shippingByVariant.has(v.id));
  const samples=eligible.slice(0,5).map(v=>{
    const a=areas(v)[0],ship=shippingByVariant.get(v.id)!;
    return {variantId:v.id,option:v.title??"Supplier option",printPosition:a.position,
      printWidth:a.width,printHeight:a.height,shippingMethod:ship.method,
      basicUSShippingCents:ship.cents};
  });
  return {providerId:p.id,providerName:p.title,
    printableVariants:variants.length,usShippableVariants:eligible.length,
    samples,rateNote};
}

/**
 * Owner-only, strictly read-only live research for the 14 unapproved styles.
 * Returns public supplier identifiers, supported print areas and US rates.
 * Does not issue a price, create a product, upload art, take money, or
 * authorize fulfillment. A supplier candidate is never an approved SKU.
 */
export async function GET(request:Request){
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const access=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!owner||!url||!anon||!access)
    return NextResponse.json({error:"Owner authentication is required."},{status:401,headers});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(access);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
    return NextResponse.json({error:"Only the verified store owner can run supplier reviews."},
      {status:403,headers});
  const offset=Number(new URL(request.url).searchParams.get("offset"));
  if(!Number.isSafeInteger(offset)||offset<0||offset>=SPECIALTY_CATALOG.length||offset%2!==0)
    return NextResponse.json({error:"Select a valid catalog review batch."},{status:400,headers});
  const selected=SPECIALTY_CATALOG.slice(offset,offset+2);
  const results=[];
  for(const style of selected){
    try{
      const providers=await supplierGet<Provider[]>(
        "/v1/catalog/blueprints/"+style.blueprintId+"/print_providers.json");
      if(!Array.isArray(providers)||providers.length===0)
        throw new Error("No suppliers returned for this blueprint.");
      // Keep requests bounded. Additional suppliers can be considered by the owner
      // when the first three cannot provide the requested print and US delivery.
      const inspected=await Promise.allSettled(providers.slice(0,3).map(p=>
        inspectProvider(style.blueprintId,p)));
      const viable=inspected.flatMap(x=>x.status==="fulfilled"?[x.value]:[])
        .sort((a,b)=>b.usShippableVariants-a.usShippableVariants||
          b.printableVariants-a.printableVariants);
      results.push({
        title:style.title,category:style.category,blueprintId:style.blueprintId,
        providersChecked:inspected.length,totalProviders:providers.length,
        candidates:viable,reviewErrors:inspected.filter(x=>x.status==="rejected").length,
        status:viable.some(p=>p.usShippableVariants>0)
          ?"SUPPLIER CANDIDATES FOUND — NOT APPROVED FOR SALE"
          :"SUPPLIER/US SHIPPING OR PRINT AREA REQUIRES REVIEW",
        checkoutEnabled:false
      });
    }catch{
      results.push({title:style.title,category:style.category,blueprintId:style.blueprintId,
        candidates:[],status:"SUPPLIER LOOKUP UNAVAILABLE",checkoutEnabled:false});
    }
  }
  return NextResponse.json({readOnly:true,offset,processed:results.length,
    totalUnapproved:SPECIALTY_CATALOG.length,previouslyConfiguredStyles:7,
    nextOffset:offset+results.length<SPECIALTY_CATALOG.length?
      offset+results.length:null,results,
    nextSteps:["Approve a particular supplier and exact variant",
      "Verify print/engraving capability and artwork dimensions",
      "Verify current supplier production costs and basic US shipping",
      "Approve a full .99 US retail price and margin",
      "Prepare a hidden Printify template and register the product",
      "Verify webhook, checkout and manual fulfillment before enabling payment"],
    note:"READ ONLY. No Printify products, orders, payments, or production were created."},
    {headers});
}
