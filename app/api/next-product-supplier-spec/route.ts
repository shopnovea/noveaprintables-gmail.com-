import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
import {NEXT_SCREEN_11_CANDIDATES} from "../../../lib/next-screen-11-candidates";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=40;
const publicHeaders={"Cache-Control":"public, s-maxage=600, stale-while-revalidate=60"};
type Provider={id?:number;location?:{country?:string};title?:string};
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id:number;is_available?:boolean;title?:string;placeholders?:Area[]};
type VariantPage=Variant[]|{variants?:Variant[]};
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>} ;
const json=(o:object,status=200,cache=false)=>NextResponse.json(o,{
 status,headers:cache?publicHeaders:{"Cache-Control":"no-store"}
});
async function supplier<T>(path:string,token:string):Promise<T>{
 const response=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  signal:AbortSignal.timeout(12000),next:{revalidate:600}
 });
 if(!response.ok)throw new Error("Supplier catalog unavailable.");
 return response.json() as Promise<T>;
}
/** Public Printify catalog attributes for eleven fixed candidates.
 * No API credentials, supplier costs, shop IDs, customer information, or
 * checkout authorization exposed. Does not authorize manufacturing.
 */
export async function GET(request:Request){
 const idText=new URL(request.url).searchParams.get("variantId")??"";
 if(!/^[1-9][0-9]{1,8}$/.test(idText))return json({available:false},400);
 const variantId=Number(idText);
 const options=NEXT_SCREEN_11_CANDIDATES.filter(v=>v.variantId===variantId);
 if(options.length!==1)return json({available:false},404);
 const item=options[0];
 try{
  const {token}=getPrintifyConfig();
  const base="/catalog/blueprints/"+item.blueprintId+
   "/print_providers/"+item.providerId;
  const [provider,variantsResponse,rates]=await Promise.all([
   supplier<Provider>("/v1/catalog/print_providers/"+item.providerId+".json",token),
   supplier<VariantPage>("/v1"+base+"/variants.json",token),
   supplier<Rates>("/v2"+base+"/shipping/"+item.shippingMethod+".json",token)
  ]);
  const candidates=Array.isArray(variantsResponse)?variantsResponse:
   Array.isArray(variantsResponse.variants)?variantsResponse.variants:[];
  const rows=candidates.filter(v=>v.id===variantId&&v.is_available!==false);
  const variant=rows.length===1?rows[0]:null;
  const places=variant?.placeholders?.filter(p=>p.position&&
   /^[a-z_]+$/.test(p.position)&&Number.isSafeInteger(p.width)&&
   Number.isSafeInteger(p.height)&&(p.width??0)>=100&&(p.height??0)>=100)??[];
  const shipping=(rates.data??[]).filter(r=>r.attributes?.variantId===variantId&&
    r.attributes?.shippingType===item.shippingMethod&&
    r.attributes?.country?.code==="US"&&
    r.attributes?.shippingCost?.firstItem?.currency==="USD")
   .map(r=>r.attributes?.shippingCost?.firstItem?.amount)
   .filter((x):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0);
  const normalized=places.map(p=>({
    position:p.position!,width:p.width!,height:p.height!,
    decorationMethod:p.decoration_method??null
  }));
  // Printify can expose optional embroidery/neck locations in addition
  // to the one print placement NOVÉA actually approved (notably Dad Cap DTF).
  // Validate EXACTLY the selected placement, method and dimensions; do not
  // count unselected catalog capabilities as printed artwork.
  const selectedAreas=item.printPositions.flatMap(position=>
    normalized.filter(p=>p.position===position&&
      p.width===item.printWidth&&p.height===item.printHeight&&
      p.decorationMethod===item.decorationMethod));
  const exactSelectedLayout=selectedAreas.length===item.printPositions.length&&
    new Set(selectedAreas.map(p=>p.position)).size===item.printPositions.length;
  const uniqueSizes=[...new Set(selectedAreas.map(p=>p.width+"x"+p.height))];
  const canEdit=exactSelectedLayout&&uniqueSizes.length===1;
  const maxShipping=shipping.length?Math.max(...shipping):null;
  return json({
    title:item.title,blueprintId:item.blueprintId,providerId:item.providerId,
    variantId,variantLabel:variant?.title??null,
    providerCountry:provider?.location?.country??null,
    publicCatalogOnly:true,areas:selectedAreas,
    supportsSharedArtwork:canEdit,
    shippingMethod:item.shippingMethod,currentUsShippingCents:maxShipping,
    retailerProposalCents:item.retailCents,
    readyForEditor:provider?.id===item.providerId&&
      provider.location?.country==="US"&&
      canEdit&&maxShipping!==null,
    checkoutActivated:false,
    note:"Public catalog only; manufacturing origin and current production costs require independent verification."
  },200,true);
 }catch{
  return json({available:false,variantId,reason:"Supplier catalog needs review"},503);
 }
}
