import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;

/** Read-only screen of simple, flat-artwork Printify products for
 * a potential NOVÉA profit-makers expansion. It cannot approve prices,
 * add buyer-facing products, create checkout sessions or place orders.
 * IDs are publicly listed Printify blueprints, not private SKU approvals.
 */
const items=[
 {title:"Hardcover Journal Matte (Lined)",category:"Journals & Notebooks",blueprintId:485},
 {title:"Spiral Notebook - Ruled Line",category:"Journals & Notebooks",blueprintId:74},
 {title:"Gloss Posters",category:"Wall Art & Posters",blueprintId:1267},
 {title:"Frosted Pint Glass, 16oz",category:"Drinkware",blueprintId:1166},
 {title:"Indoor and Outdoor Silk Posters",category:"Wall Art & Posters",blueprintId:763},
 {title:"Garden & House Banner",category:"Home Decor",blueprintId:976},
 {title:"Scented Soy Candle, 9oz",category:"Home Decor",blueprintId:1048},
 {title:"Scented Soy Candle (Multi-Size, Amber Jar)",category:"Home Decor",blueprintId:1468},
 {title:"Scented Soy Candles with Black Lid, 4 and 9oz",category:"Home Decor",blueprintId:1943},
 {title:"Scented Candles, Coconut Apricot Wax, 4oz/9oz",category:"Home Decor",blueprintId:1488},
 {title:"Scented Soy Candles with White Lid, 9oz",category:"Home Decor",blueprintId:755},
 {title:"Frosted Glass Candle, 11oz",category:"Home Decor",blueprintId:1657},
 {title:"Scented Soy Candles, 13.75oz",category:"Home Decor",blueprintId:805},
 {title:"Tin Candles",category:"Home Decor",blueprintId:1379},
 {title:"Glass Candle, 11oz",category:"Home Decor",blueprintId:1695},
 {title:"Scented Candle - Full Glass, 11oz",category:"Home Decor",blueprintId:727},
 {title:"Soy Wax Candle in Jar, 9oz",category:"Home Decor",blueprintId:2665},
 {title:"Scented Soy Candle, 14oz Engraving",category:"Home Decor",blueprintId:2664},
] as const;
const headers={"Cache-Control":"public, s-maxage=1800, stale-while-revalidate=1800"};
type Provider={id?:number;title?:string;location?:{country?:string};country?:string};
type Blueprint={id?:number;title?:string};
type Variant={id?:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number;
   decoration_method?:string}>};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;
  variantId?:number;country?:{code?:string};shippingCost?:{
  firstItem?:{amount?:number;currency?:string}}}}>} ;
const fail=(message:string,status=503)=>
  NextResponse.json({error:message,readOnly:true},{status,headers:{"Cache-Control":"no-store"}});

async function read<T>(path:string,token:string):Promise<T>{
  if(!/^\/v[12]\/catalog\//.test(path)||path.includes(".."))
    throw new Error("Unsupported supplier read.");
  const result=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    next:{revalidate:3600},signal:AbortSignal.timeout(12500),
  });
  if(!result.ok)throw new Error("Supplier HTTP "+result.status);
  return result.json() as Promise<T>;
}
async function checkProvider(blueprint:number,source:Provider,token:string){
  const id=source.id;
  if(!id||id===99)return {providerId:id??null,
    status:"HOLD — no fixed U.S. provider",variantCount:0,ratedVariants:0};
  try{
    const provider=await read<Provider>("/v1/catalog/print_providers/"+id+".json",token);
    const country=provider.location?.country??provider.country??null;
    if(provider.id!==id||country!=="US")return {
      providerId:id,providerName:provider.title??source.title??"Supplier",
      providerCountry:country,status:"HOLD — provider is not U.S.-addressed",
      variantCount:0,ratedVariants:0,
    };
    const base="/catalog/blueprints/"+blueprint+"/print_providers/"+id;
    const [variantsResponse,shippingResponse]=await Promise.all([
      read<Variants>("/v1"+base+"/variants.json",token),
      read<Methods>("/v2"+base+"/shipping.json",token),
    ]);
    const variants=Array.isArray(variantsResponse)?variantsResponse:
      variantsResponse.variants??[];
    const printable=variants.filter(v=>
      Number.isSafeInteger(v.id)&&v.is_available!==false&&
      v.placeholders?.some(p=>/^[a-z_]+$/.test(p.position||"")&&
        Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
        (p.width??0)>=100&&(p.height??0)>=100));
    const methods=new Set((shippingResponse.data??[]).map(m=>m.attributes?.name));
    const rates=new Map<number,{shippingCents:number;shippingMethod:string}>();
    for(const method of ["economy","standard"] as const){
      if(!methods.has(method))continue;
      try{
        const rows=await read<Rates>("/v2"+base+"/shipping/"+method+".json",token);
        const amounts=new Map<number,number[]>();
        for(const row of rows.data??[]){
          const a=row.attributes,c=a?.shippingCost?.firstItem;
          if(a?.shippingType!==method||a?.country?.code!=="US"||
             c?.currency!=="USD"||!Number.isSafeInteger(a.variantId)||
             !Number.isSafeInteger(c.amount)||(c.amount??-1)<0)continue;
          const list=amounts.get(a.variantId!)??[];
          list.push(c.amount!);amounts.set(a.variantId!,list);
        }
        for(const [variantId,values] of amounts){
          // The cheapest available *method*, not the cheapest ambiguous zone:
          // take the highest U.S. rate for that method to avoid underquoting.
          if(!rates.has(variantId))rates.set(variantId,{
            shippingCents:Math.max(...values),shippingMethod:method,
          });
        }
      }catch{/* Never call an unverified rate free or quote it as known. */}
    }
    const shippable=printable.filter(v=>rates.has(v.id!));
    return {
      providerId:id,providerName:provider.title??source.title??"Supplier",
      providerCountry:"US",
      status:shippable.length?
       "FIXED US PROVIDER + PRINT AREA + EXACT US SHIPPING VERIFIED — COST STILL NEEDED":
       printable.length?
       "HOLD — variants printable but exact US shipping unverified":
       "HOLD — no currently printable variant",
      variantCount:variants.length,printableVariants:printable.length,
      ratedVariants:shippable.length,
      samples:shippable.slice(0,3).map(v=>({
        variantId:v.id,option:v.title??"Variant",
        printAreas:v.placeholders?.filter(p=>
          (p.width??0)>=100&&(p.height??0)>=100)
          .map(p=>({position:p.position,width:p.width,height:p.height,
            decorationMethod:p.decoration_method??null})),
        ...rates.get(v.id!)!,
      })),
    };
  }catch(error){
    return {providerId:id,providerName:source.title??"Supplier",
      status:"HOLD — supplier lookup failed",
      error:error instanceof Error?error.message.slice(0,75):"Lookup failed",
      ratedVariants:0};
  }
}
export async function GET(request:Request){
  const raw=new URL(request.url).searchParams.get("index")??"";
  if(!/^(?:[0-9]|1[0-7])$/.test(raw))
    return fail("Select one profit-maker candidate index from 0 to 17.",400);
  const index=Number(raw),item=items[index];
  if(!item)return fail("Product is not in the research catalog.",404);
  if(!item.blueprintId)return NextResponse.json({
    readOnly:true,index,title:item.title,category:item.category,
    blueprintId:null,status:"HOLD — missing verified Printify blueprint ID",
    providerCandidates:[],readyForCostResearch:false,saleEnabled:false,
  },{headers});
  try{
    const {token}=getPrintifyConfig();
    const [blueprint,providers]=await Promise.all([
      read<Blueprint>("/v1/catalog/blueprints/"+item.blueprintId+".json",token),
      read<Provider[]>("/v1/catalog/blueprints/"+item.blueprintId+"/print_providers.json",token),
    ]);
    if(blueprint.id!==item.blueprintId||!Array.isArray(providers))
      return fail("Blueprint or provider catalog not verified.");
    // Fixed providers only; a dynamic provider choice cannot guarantee a U.S.
    // origin or stable supplier for the customer.
    const candidates=providers.filter(p=>Number.isSafeInteger(p.id)&&p.id!==99)
      .slice(0,5);
    const results=await Promise.allSettled(candidates.map(p=>
      checkProvider(item.blueprintId!,p,token)));
    const checked=results.map((x,i)=>x.status==="fulfilled"?x.value:
      {providerId:candidates[i]?.id,status:"HOLD — provider check failed",
       ratedVariants:0});
    checked.sort((a,b)=>(b.ratedVariants??0)-(a.ratedVariants??0));
    const ready=checked.some(x=>(x.ratedVariants??0)>0);
    return NextResponse.json({
      readOnly:true,index,title:item.title,category:item.category,
      blueprintId:item.blueprintId,supplierCatalogTitle:blueprint.title,
      providersFound:providers.length,providersChecked:candidates.length,
      readyForCostResearch:ready,
      status:ready?"SUPPLIER + US SHIPPING CANDIDATE FOUND; NOT YET FOR SALE":
        "HOLD — exact supplier/US shipping not yet established",
      providerCandidates:checked,supplierProductionCostVerified:false,
      ownerRetailApproved:false,checkoutActivated:false,
      note:"U.S. provider address alone does not certify U.S. manufacturing. No costs or margins verified, no orders, manufacturing or publication.",
    },{headers});
  }catch(error){
    return fail("Profit-maker supplier check unavailable: "+
      (error instanceof Error?error.message.slice(0,100):"Unknown supplier error"));
  }
}
