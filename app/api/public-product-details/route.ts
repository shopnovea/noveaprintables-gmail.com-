import "server-only";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {customerFacing,noAop} from "../../../lib/customer-facing-text";
import {realPhotosOnly,photoStats} from "../../../lib/real-photos";
import {expansionCatalogOptions} from "../../../lib/novea-expansion-sale";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=30;

const listed=new Map(NOV_PUBLIC_288_STYLES.map(p=>[p.blueprintId,p]));
const photoHost="images.printify.com";
type SupplierFeature={name?:unknown;description?:unknown};
type SupplierBlueprint={
  id?:unknown;title?:unknown;description?:unknown;brand?:unknown;
  model?:unknown;images?:unknown;features?:unknown;care_instructions?:unknown
};
function safeText(raw:unknown,max=3800):string{
  if(typeof raw!=="string")return "";
  return raw.replace(/<br\s*\/?>/gi,"\n")
    .replace(/<li\b[^>]*>/gi,"\n• ")
    .replace(/<\/(?:p|div|li|ul|ol|h[1-6])\s*>/gi,"\n")
    .replace(/<[^>]*>/g,"")
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39|#34|#\d+|#x[0-9a-f]+);/gi,entity=>{
      const low=entity.toLowerCase();
      const named:Record<string,string>={
        "&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',
        "&apos;":"'","&nbsp;":" ","&#39;":"'","&#34;":'"'
      };
      if(named[low])return named[low];
      if(low.startsWith("&#")){
        const isHex=low.startsWith("&#x");
        const n=parseInt(low.slice(isHex?3:2,-1),isHex?16:10);
        return n>0&&n<=0x10ffff?String.fromCodePoint(n):"";
      }
      return entity;
    })
    .replace(/[ \t]+\n/g,"\n").replace(/\n[ \t]+/g,"\n")
    .replace(/\n{3,}/g,"\n\n").replace(/[ \t]{3,}/g," ")
    .trim().slice(0,max);
}
function officialPhoto(value:unknown):value is string{
  if(typeof value!=="string")return false;
  try{
    const url=new URL(value);
    return url.protocol==="https:"&&url.hostname===photoHost;
  }catch{return false;}
}
/** Detail lookups happen ONLY when customers open a product.
 * No Printify calls on catalog page load, sorting or price display.
 * The supplier key and provider/cost data never reach the browser.
 */
export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  const raw=params.get("blueprintId");
  // Product details dropdown on shop cards needs only the words, not photos.
  const textOnly=params.get("text")==="1";
  if(!raw||!/^[1-9]\d{0,5}$/.test(raw))
    return NextResponse.json({error:"Invalid product."},{status:400});
  const blueprintId=Number(raw);
  // Original 288 styles, plus any newer product that has options for sale.
  let selected:{title:string;brand:string}|undefined=listed.get(blueprintId);
  if(!selected){
    const opts=await expansionCatalogOptions(blueprintId).catch(()=>[]);
    if(opts.length)selected={title:"",brand:""};
  }
  if(!selected)return NextResponse.json({error:"Product not listed."},{status:404});
  try{
    const {token}=getPrintifyConfig();
    const response=await fetch(
      "https://api.printify.com/v1/catalog/blueprints/"+blueprintId+".json",{
      method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      next:{revalidate:86400},signal:AbortSignal.timeout(13000)
    });
    if(!response.ok)throw Error("Supplier details unavailable.");
    const item=await response.json() as SupplierBlueprint;
    if(item.id!==blueprintId)throw Error("Unexpected supplier details.");
    const details=customerFacing(safeText(item.description,4800));
    const features=Array.isArray(item.features)
      ?(item.features as SupplierFeature[]).slice(0,12).map(x=>({
        title:noAop(safeText(x?.name,120)),details:customerFacing(safeText(x?.description,450))
      })).filter(x=>x.title)
      :[];
    const care=Array.isArray(item.care_instructions)
      ?item.care_instructions.slice(0,10).map(x=>safeText(x,250)).filter(Boolean)
      :[];
    // Real photos only (Printify's lists mix in flat drawings).
    photoStats.checked=0;photoStats.failed=0;photoStats.drawings=0;
    const images=!textOnly&&Array.isArray(item.images)
      ?(await realPhotosOnly([...new Set(item.images.filter(officialPhoto))].slice(0,30))).slice(0,16)
      :[];
    return NextResponse.json({
      blueprintId,title:noAop(selected.title||safeText(item.title,120)),description:details||null,
      brand:safeText(item.brand,100)||selected.brand,
      model:safeText(item.model,100)||null,
      features,care,images,
      photoCheck:{...photoStats},
      priceCents:null,
      note:"Details are from the blank-product supplier catalog. Exact size/color, printing area and selling price depend on the finished option approved by NOVÉA."
    },{headers:{"Cache-Control":"public, s-maxage=86400, stale-while-revalidate=604800"}});
  }catch{
    return NextResponse.json({
      blueprintId,title:selected.title,description:null,
      features:[],care:[],images:[],
      priceCents:null,
      error:"Supplier specifications could not be loaded.",
    },{status:503,headers:{"Cache-Control":"no-store"}});
  }
}