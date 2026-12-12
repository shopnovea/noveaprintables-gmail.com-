import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../../lib/printify";
import {SELECTED_NEW_ARRIVALS} from "../../../../lib/selected-new-arrivals";
import {BABY_KIDS_SALE_OPTIONS} from "../../../../lib/baby-kids-sale-options";
import {parseBabyKidsSizeColor,compareBabyKidsSizes} from "../../../../lib/baby-kids-option-label";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=45;
const flags=[
// These styles passed the owner-only full-size/color fixed US supplier audit.
// This endpoint provides PRINT SPECS, NOT cost or sale authorization.
 {index:0,provider:29}, {index:2,provider:217}, {index:3,provider:29},
 {index:4,provider:74}, {index:7,provider:217}, {index:8,provider:39},
 {index:9,provider:39}, {index:10,provider:39}, {index:11,provider:39},
 {index:12,provider:217}, {index:14,provider:39},
] as const;
type Variant={id?:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;decoration_method?:string;width?:number;height?:number}>};
type Catalog=Variant[]|{variants?:Variant[]};
const positions=["front","front_dtg","front_side_dtf","front_dtf","dtf_f","front_left_chest","left_chest"];
export async function GET(request:Request){
 const raw=new URL(request.url).searchParams.get("style");
 if(!raw||!/^(?:[0-9]|10)$/.test(raw))
  return NextResponse.json({error:"Select an approved Baby & Kids style."},{status:400});
 const chosen=flags[Number(raw)];
 if(!chosen)return NextResponse.json({error:"Unsupported style."},{status:404});
 const item=SELECTED_NEW_ARRIVALS.filter(x=>x.category==="Baby & Kids")[chosen.index];
 if(!item?.blueprintId)return NextResponse.json({error:"Catalog item unavailable."},{status:404});
 try{
  const {token}=getPrintifyConfig();
  const url="https://api.printify.com/v1/catalog/blueprints/"+item.blueprintId+
    "/print_providers/"+chosen.provider+"/variants.json";
  const response=await fetch(url,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(14000)});
  if(!response.ok)throw new Error("The selected print supplier is unavailable.");
  const rawVariants=await response.json() as Catalog;
  const variants=Array.isArray(rawVariants)?rawVariants:rawVariants.variants??[];
  // Only the eleven reviewed providers are listed. Every size/color ID is
  // supplier-issued and separately revalidated against exact shop cost,
  // print placement, US shipping and margin before it can take payment.
  const output=variants.flatMap(variant=>{
   if(!Number.isSafeInteger(variant.id))return [];
   // Black/S is a separately owner-priced replacement and must not
   // appear as an option inside the original $30.99 Atomic Blue listing.
   if(variant.id===87633)return [];
   const area=positions.flatMap(pos=>
     (variant.placeholders??[]).filter(p=>p.position===pos&&
       ["dtg","dtf"].includes(p.decoration_method??"")&&
       Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
       (p.width??0)>=100&&(p.height??0)>=100)).at(0);
   if(!area)return [];
   const label=typeof variant.title==="string"?variant.title.trim():"";
   const {size,color,valid}=parseBabyKidsSizeColor(label);
   if(!valid)return [];
   return [{variantId:variant.id!,option:label,size,color,
     inStock:variant.is_available!==false,
     position:area.position!,decorationMethod:area.decoration_method!,
     width:area.width!,height:area.height!}];
  });
  const sample=BABY_KIDS_SALE_OPTIONS[Number(raw)];
  if(!sample||sample.blueprintId!==item.blueprintId||
     sample.providerId!==chosen.provider||!output.some(v=>
       v.variantId===sample.variantId))
    throw new Error("Fixed supplier identity or registered sample SKU changed.");
  const sizes=Array.from(new Set(output.map(v=>v.size))).sort(compareBabyKidsSizes);
  const colors=Array.from(new Set(output.map(v=>v.color))).sort((a,b)=>
    a.localeCompare(b,undefined,{sensitivity:"base"}));
  return NextResponse.json({
    style:Number(raw),title:item.title,blueprintId:item.blueprintId,
    providerId:chosen.provider,sourceImage:item.sourceImage,
    sizes,colors,variants:output,
    checkoutApproved:false,
    note:"All supplier-listed sizes and colors are shown, including temporarily out-of-stock variants. Out-of-stock options cannot be ordered. Each in-stock combination still requires exact manufacturing cost and U.S. shipping verification before payment."
   },{headers:{"Cache-Control":"public, max-age=0, s-maxage=120"}});
 }catch{
  return NextResponse.json({error:"Supplier print specifications unavailable."},
    {status:503,headers:{"Cache-Control":"no-store"}});
 }
}
