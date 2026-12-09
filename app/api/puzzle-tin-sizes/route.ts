import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const BLUEPRINT=532,PROVIDER=59,APPROVED_SAMPLE=68984;
const SIZES=[30,110,252,500,1000,2000] as const;
type PrintArea={position?:string;decoration_method?:string;
  width?:number;height?:number};
type SupplierVariant={id?:number;title?:string;is_available?:boolean;
  placeholders?:PrintArea[]};
type Variants=SupplierVariant[]|{variants?:SupplierVariant[]};
type Selected={
 pieces:number;variantId:number;option:string;printWidth:number;
 printHeight:number;printPosition:string;decorationMethod:string;
};

/** A read-only catalog of actual Printify provider-59 puzzle variants.
 * These are product SIZE choices, NOT checkout authorizations.
 * Unknown, disabled or dimensionless variants are never given SKU IDs.
 */
export async function GET(){
 try{
  const {token}=getPrintifyConfig();
  const response=await fetch(
   "https://api.printify.com/v1/catalog/blueprints/"+
      BLUEPRINT+"/print_providers/"+PROVIDER+"/variants.json",{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   next:{revalidate:180},signal:AbortSignal.timeout(14000)
  });
  if(!response.ok)throw Error("Puzzle supplier variant catalog unavailable.");
  const raw=await response.json() as Variants;
  const variants=Array.isArray(raw)?raw:raw.variants??[];
  if(!Array.isArray(variants))throw Error("Invalid supplier variant listing.");
  const found:Selected[]=[];
  for(const row of variants){
   if(row.is_available===false||!Number.isSafeInteger(row.id)||
      !row.title)continue;
   const text=row.title;
   const counts=[...text.matchAll(/(?:^|[^0-9])(?:30|110|252|500|1000|2000)\s*(?:pcs|pieces|piece)\b/gi)]
     .map(m=>Number(m[0].match(/(?:30|110|252|500|1000|2000)/)?.[0]));
   const size=counts.length===1?counts[0]:null;
   if(size===null||!SIZES.includes(size as typeof SIZES[number]))continue;
   const areas=(row.placeholders??[]).filter(p=>
     p.position==="front"&&
     typeof p.decoration_method==="string"&&
     Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
     (p.width??0)>=100&&(p.height??0)>=100);
   if(areas.length!==1)continue;
   found.push({pieces:size,variantId:row.id!,option:text,
     printWidth:areas[0].width!,printHeight:areas[0].height!,
     printPosition:areas[0].position!,decorationMethod:areas[0].decoration_method!});
  }
  const sample=found.filter(v=>v.variantId===APPROVED_SAMPLE);
  if(sample.length!==1||sample[0].pieces!==252)
    throw Error("Expected supplier's exact approved 252-piece puzzle SKU is missing.");
  // Never map one piece count to an ambiguous supplier variant.
  const cleaned=SIZES.flatMap(pieces=>{
    const rows=found.filter(v=>v.pieces===pieces);
    return rows.length===1?rows:[];
  });
  return NextResponse.json({
   blueprintId:BLUEPRINT,providerId:PROVIDER,
   variants:cleaned,
   checkoutApprovedOnlyFor:[APPROVED_SAMPLE],
   note:"Real supplier sizes. No price or checkout authorization is inferred."
  },{headers:{"Cache-Control":"public, max-age=0, s-maxage=180"}});
 }catch{
  return NextResponse.json({
   error:"Exact Printify puzzle size variants temporarily unavailable.",
   variants:[],checkoutApprovedOnlyFor:[APPROVED_SAMPLE]
  },{status:503,headers:{"Cache-Control":"no-store"}});
 }
}
