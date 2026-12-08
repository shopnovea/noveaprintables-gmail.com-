import { NextResponse } from "next/server";
import { getPrintifyConfig } from "../../../lib/printify";
import { SELECTED_NEW_ARRIVALS } from "../../../lib/selected-new-arrivals";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;

const cases=SELECTED_NEW_ARRIVALS.filter(p=>
  p.category==="Phone Cases & Accessories" &&
  /case/i.test(p.title) && Number.isSafeInteger(p.blueprintId)
);
type Provider={id?:number;title?:string;location?:{country?:string;city?:string;region?:string}};
type BlueprintProvider={id?:number;title?:string};
type Variant={id?:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number;
    decoration_method?:string}>};
type Variants=Variant[]|{variants?:Variant[]};
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
  country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>};
const headers={"Cache-Control":"public, s-maxage=600, stale-while-revalidate=120",
  "X-Content-Type-Options":"nosniff"};
const reply=(value:object,status=200)=>NextResponse.json(value,{status,headers});

async function readPrintify<T>(endpoint:string,token:string):Promise<T>{
  if(!/^\/v[12]\/catalog\//.test(endpoint)||endpoint.includes(".."))
    throw Error("Unsupported catalog request");
  const response=await fetch("https://api.printify.com"+endpoint,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    next:{revalidate:600},signal:AbortSignal.timeout(12000)
  });
  if(!response.ok)throw Error("Supplier catalog response: "+response.status);
  return response.json() as Promise<T>;
}

/**
 * Read-only, strictly whitelisted public supplier attributes.
 * Nothing in this response authorizes Stripe payment, product registration
 * or Printify production. Production costs and shop credentials stay private.
 * Only known NOVÉA case blueprints are queryable.
 */
export async function GET(request:Request){
  const raw=new URL(request.url).searchParams.get("blueprintId")??"";
  if(!/^[1-9][0-9]{0,7}$/.test(raw))return reply({error:"Choose a known NOVÉA phone case blueprint."},400);
  const blueprintId=Number(raw);
  const item=cases.find(p=>p.blueprintId===blueprintId);
  if(!item)return reply({error:"This phone case is not in NOVÉA's shortlist."},404);
  try {
    const {token}=getPrintifyConfig();
    const [offered,allProviders]=await Promise.all([
      readPrintify<BlueprintProvider[]>("/v1/catalog/blueprints/"+blueprintId+
        "/print_providers.json",token),
      readPrintify<Provider[]>("/v1/catalog/print_providers.json",token)
    ]);
    if(!Array.isArray(offered)||!Array.isArray(allProviders))
      throw Error("Supplier provider inventory unavailable");
    const availableIds=new Set(offered.map(p=>p.id));
    const us=allProviders.filter(p=>p.id&&availableIds.has(p.id)&&
      p.location?.country==="US").slice(0,4);
    const results=await Promise.all(us.map(async provider=>{
      const id=provider.id!;
      const base="/catalog/blueprints/"+blueprintId+"/print_providers/"+id;
      try{
        const variants=await readPrintify<Variants>("/v1"+base+"/variants.json",token);
        const rows=Array.isArray(variants)?variants:
          Array.isArray(variants.variants)?variants.variants:[];
        const supported=rows.filter(v=>Number.isSafeInteger(v.id)&&
          v.is_available!==false&&v.placeholders?.some(a=>
            a.position&&Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&
            (a.width??0)>=100&&(a.height??0)>=100));
        let shippingMethod:"economy"|"standard"|null=null;
        let priceById=new Map<number,number>();
        for(const method of ["economy","standard"] as const){
          try{
            const response=await readPrintify<Rates>("/v2"+base+"/shipping/"+method+".json",token);
            const matched=new Map<number,number>();
            for(const entry of response.data??[]){
              const a=entry.attributes,p=a?.shippingCost?.firstItem;
              if(a?.shippingType===method&&a.country?.code==="US"&&
                p?.currency==="USD"&&Number.isSafeInteger(a.variantId)&&
                Number.isSafeInteger(p.amount)&&(p.amount??-1)>=0){
                matched.set(a.variantId!,Math.max(matched.get(a.variantId!)??0,p.amount!));
              }
            }
            if(matched.size){priceById=matched;shippingMethod=method;break}
          }catch{/* Another shipping method may be available. */}
        }
        const shippable=supported.filter(v=>priceById.has(v.id!));
        return {
          providerId:id,providerName:provider.title??"Printify provider",
          country:"US",shippingMethod,
          availableVariantCount:supported.length,
          usShippingVerifiedCount:shippable.length,
          examples:shippable.slice(0,8).map(v=>{
            const printArea=v.placeholders?.find(a=>a.position&&
              Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&
              (a.width??0)>=100&&(a.height??0)>=100);
            return {
              variantId:v.id!,model:v.title??"Unspecified device",
              printPosition:printArea?.position,
              printWidth:printArea?.width,printHeight:printArea?.height,
              decorationMethod:printArea?.decoration_method??null,
              basicUsShippingCents:priceById.get(v.id!)??null
            };
          }),
          // Cost verification requires a matching private Printify template.
          costVerified:false,checkoutActivated:false
        };
      }catch{return {
        providerId:id,providerName:provider.title??"Printify provider",
        country:"US",status:"Needs supplier review",checkoutActivated:false
      }}
    }));
    return reply({
      title:item.title,blueprintId,
      usaAddressProviderCount:us.length,
      additionalProviderCountNotChecked:Math.max(0,allProviders.filter(p=>
        p.id&&availableIds.has(p.id)&&p.location?.country==="US").length-us.length),
      providers:results,
      checkoutActivated:false,
      nextRequirement:"Check exact private template production costs, all US shipping rates, print positions, owner-approved retail margin, store registration and checkout.",
      note:"U.S. provider address is not a guarantee of U.S. manufacturing. No supplier products, manufacturing orders, or payments were created."
    });
  }catch{
    return reply({title:item.title,blueprintId,checkoutActivated:false,
      error:"Supplier verification could not be completed."},503);
  }
}
