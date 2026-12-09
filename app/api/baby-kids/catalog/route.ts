import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../../lib/printify";
import {SELECTED_NEW_ARRIVALS} from "../../../../lib/selected-new-arrivals";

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
  const output=variants.flatMap(variant=>{
   if(variant.is_available===false||!Number.isSafeInteger(variant.id))return [];
   const area=positions.flatMap(pos=>
     (variant.placeholders??[]).filter(p=>p.position===pos&&
       ["dtg","dtf"].includes(p.decoration_method??"")&&
       Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
       (p.width??0)>=100&&(p.height??0)>=100)).at(0);
   if(!area)return [];
   return [{variantId:variant.id!,option:variant.title??"Supplier option",
     position:area.position!,decorationMethod:area.decoration_method!,
     width:area.width!,height:area.height!}];
  });
  return NextResponse.json({
    style:Number(raw),title:item.title,blueprintId:item.blueprintId,
    providerId:chosen.provider,sourceImage:item.sourceImage,variants:output,
    checkoutApproved:false,
    note:"Supplier print dimensions only; real checkout requires per-SKU approval and current cost, shipping and artwork checks."
   },{headers:{"Cache-Control":"public, max-age=0, s-maxage=60"}});
 }catch{
  return NextResponse.json({error:"Supplier print specifications unavailable."},
    {status:503,headers:{"Cache-Control":"no-store"}});
 }
}
