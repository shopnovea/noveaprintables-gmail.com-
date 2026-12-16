import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../../lib/printify";
import {resolveBabyKidsVariant} from "../../../../lib/baby-kids-variant-resolver";
import {youthCompetitorSku,YOUTH_COMPETITOR_FIXED} from "../../../../lib/youth-competitor-sale";
import {longSleeveReplacementSku} from "../../../../lib/long-sleeve-replacement-sale";
import {budgetGarmentSku} from "../../../../lib/budget-garment-sale";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"public, max-age=0, s-maxage=300"};
type ImageFile={src?:string;variant_ids?:number[]};
type ShopProduct={
 id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;
 variants?:Array<{id?:number;is_enabled?:boolean}>;
 views?:Array<{position?:string;files?:ImageFile[]}>;
};
type List={data?:ShopProduct[];last_page?:number};
const isSupplierImage=(s:string)=>{
 try{const u=new URL(s);
   return u.protocol==="https:"&&u.hostname==="images.printify.com"&&
     /\.(?:svg|jpe?g|png|webp)$/i.test(u.pathname);
 }catch{return false;}
};
/** Return ONLY a Printify-authored original blank supplier product view
 * explicitly attached by Printify to this size/color SKU.
 * Never show the image from a different color, recolor it ourselves, or
 * expose the dummy DO NOT PRINT art baked into private mockup renders.
 */
export async function GET(request:Request){
 const query=new URL(request.url).searchParams;
 const raw=query.get("variantId");
 const guideRequested=query.get("format")==="guide";
 const unavailable=()=>guideRequested
   ?new Response(null,{status:404,headers})
   :NextResponse.json({src:null,exact:false},{headers});
 if(!raw||!/^[1-9][0-9]{1,8}$/.test(raw))
   return unavailable();
 const variantId=Number(raw);
 try{
  const competitor=youthCompetitorSku(variantId);
  const longSleeve=longSleeveReplacementSku(variantId);
  const budget=budgetGarmentSku(variantId);
  const approved=longSleeve??budget??competitor??await resolveBabyKidsVariant(variantId);
  if(!approved)return unavailable();
  const {token,shopId}=getPrintifyConfig();
  const prefix=longSleeve
    ?"NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — "+
      "Youth Long Sleeve Competitor Tee — 1141-217-87633"
    :budget
    ?"NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — "+
      budget.title+" — "+budget.blueprintId+"-"+budget.providerId+
      "-"+budget.variantId
    :competitor
      ?"NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — "+
        YOUTH_COMPETITOR_FIXED.title+" — 1142-217-87747"
      :"NOVÉA INTERNAL BABY KIDS DO NOT PRINT — "+approved.title+
        " — "+approved.blueprintId+"-"+approved.providerId+" — PART ";
  let picked:ShopProduct|null=null;
  // 50-item Printify inventory pages are often too large for the
  // 2 MB Next.js data cache. Keep the same 1000-product limit with
  // 25-item pages so repeated SKU-specific photo views can use cache.
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const response=await fetch("https://api.printify.com/v1/shops/"+
     shopId+"/products.json?page="+page+"&limit=25",{
       headers:{Authorization:"Bearer "+token,Accept:"application/json"},
       next:{revalidate:300},signal:AbortSignal.timeout(12000),
     });
   if(!response.ok)break;
   const data=await response.json() as List;
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))break;
   const matches=data.data.filter(p=>p.visible===false&&
     (budget||competitor||longSleeve?p.title===prefix:p.title?.startsWith(prefix))&&
     p.blueprint_id===approved.blueprintId&&
     p.print_provider_id===approved.providerId&&
     p.variants?.some(v=>v.id===variantId&&v.is_enabled===true));
   if(matches.length!==0){
      if(matches.length!==1||picked)return unavailable();
      picked=matches[0];
   }
   if(page>=data.last_page!)break;
  }
  if(!picked?.id)return unavailable();
  const response=await fetch("https://api.printify.com/v1/shops/"+
    shopId+"/products/"+encodeURIComponent(picked.id)+".json",{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    next:{revalidate:300},signal:AbortSignal.timeout(12000),
  });
  if(!response.ok)return unavailable();
  const detail=await response.json() as ShopProduct;
  if(detail.id!==picked.id||detail.visible!==false||
    detail.blueprint_id!==approved.blueprintId||
    detail.print_provider_id!==approved.providerId||
    !(budget||competitor||longSleeve?detail.title===prefix:detail.title?.startsWith(prefix)))
    return unavailable();
  const options=(detail.views??[])
    .filter(v=>/^(?:front|front_dtg|front_dtf|dtf_f|front_left_chest|left_chest)$/i
      .test(v.position??""))
    .flatMap(v=>v.files??[])
    .filter(f=>f.variant_ids?.includes(variantId)&&
       typeof f.src==="string"&&isSupplierImage(f.src))
    .sort((a,b)=>/\.(?:png|jpe?g|webp)$/i.test(a.src??"")?-1:
      /\.(?:png|jpe?g|webp)$/i.test(b.src??"")?1:0);
  if(guideRequested){
    // Only a supplier-authored, SKU-linked, blank SVG with a real
    // Printify placeholder can be shown as a print placement guide.
    // Never use a mockup with sample artwork or guess a rectangle.
    const native=options.find(f=>typeof f.src==="string"&&
      /\.svg$/i.test(new URL(f.src).pathname));
    if(!native?.src)return unavailable();
    const asset=await fetch(native.src,{
      next:{revalidate:300},signal:AbortSignal.timeout(12000),
    });
    if(!asset.ok)return unavailable();
    const source=await asset.text();
    if(source.length>200000||!source.trimStart().startsWith("<svg"))
      return unavailable();
    const actualPrintArea=/(<svg\b[^>]*\bid="placeholder_front"[^>]*\bvisibility=")hidden(")/;
    if(!actualPrintArea.test(source))return unavailable();
    const shown=source.replace(actualPrintArea,"$1visible$2");
    return new Response(shown,{headers:{
      ...headers,"Content-Type":"image/svg+xml; charset=utf-8",
      "X-Content-Type-Options":"nosniff",
    }});
  }
  // The replacement's private cost record can contain a DTF sample.
  // Return ONLY the supplier's native blank SVG for this exact SKU,
  // never a photographic mockup with the DO NOT PRINT sample art baked in.
  const displayOptions=(budget||competitor||longSleeve)?options.filter(f=>
    typeof f.src==="string"&&/\.svg$/i.test(new URL(f.src).pathname)):options;
  if(!displayOptions[0]?.src)return unavailable();
  return NextResponse.json({variantId,src:displayOptions[0].src,exact:true,
    viewType:/\.svg$/i.test(displayOptions[0].src)?"Printify native blank view":
      "Printify supplier product photo"},{headers});
 }catch{return unavailable();}
}
