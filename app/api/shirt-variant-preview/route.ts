import {MAX_PRINTIFY_PAGES} from "../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { additionalApprovedVariant } from "../../../lib/additional-approved-merch";
import { getPrintifyConfig } from "../../../lib/printify";
import { colorSwatchColor } from "../../creative-studio/products/productSelectionColor";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const cacheHeaders={
  "Cache-Control":"public, max-age=0, s-maxage=1800, stale-while-revalidate=3600",
  "X-Content-Type-Options":"nosniff",
};
const shirtStyles=new Set([
  "Classic Crew Neck","Premium Crew Neck",
  "Premium V-Neck","Classic Women's V-Neck",
]);

type ProductView={
  position?:string;
  files?:Array<{src?:string;variant_ids?:number[]}>;
};
type ShopProduct={
  id?:string;title?:string;visible?:boolean;
  blueprint_id?:number;print_provider_id?:number;
  variants?:Array<{id?:number;options?:number[]}>;
  options?:Array<{name?:string;type?:string;values?:Array<{
    id?:number;title?:string;colors?:string[];
  }>;}>;
  views?:ProductView[];
  images?:Array<{src?:string;variant_ids?:number[];position?:string}>;
};
type ListResponse={data?:ShopProduct[];last_page?:number};

/** Exact approved supplier variant only, no orders, printing or writes. */
export async function GET(request:Request) {
  const url=new URL(request.url);
  const rawId=url.searchParams.get("variantId");
  const id=rawId&&/^[1-9][0-9]{1,8}$/.test(rawId)?Number(rawId):0;
  const svgRequested=url.searchParams.get("format")==="svg";
  const photoRequested=url.searchParams.get("format")==="photo";
  function unavailable(){
    return svgRequested
      ?new Response(null,{status:404,headers:cacheHeaders})
      :NextResponse.json({src:null,exact:false},{headers:cacheHeaders});
  }

  const approved=id?additionalApprovedVariant(id):null;
  if(!approved||!shirtStyles.has(approved.title))return unavailable();

  try {
    const {token,shopId}=getPrintifyConfig();
    const a="NOVÉA INTERNAL TEMPLATE — "+approved.title;
    const b="NOVÉA INTERNAL UNPRICED DO NOT PRINT — "+approved.title;
    const templates:ShopProduct[]=[];
    // 50-item pages can exceed Next.js's 2 MB data-cache limit. Smaller
    // 25-item pages retain the same 500-product maximum lookup coverage,
    // but are cacheable across repeated color/photo requests.
    for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
      const endpoint="https://api.printify.com/v1/shops/"+shopId+
        "/products.json?page="+page+"&limit=25";
      const res=await fetch(endpoint,{
        headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        next:{revalidate:1800},signal:AbortSignal.timeout(12000),
      });
      if(!res.ok)throw new Error("Supplier temporarily unavailable");
      const result=await res.json() as ListResponse;
      if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page))
        throw new Error("Supplier response malformed");
      for(const p of result.data){
        if(p.visible===false&&p.blueprint_id===approved.blueprintId&&
          p.print_provider_id===approved.providerId&&
          (p.title?.startsWith(a)||p.title?.startsWith(b))&&
          p.variants?.some(v=>v.id===id)&&p.id)
          templates.push(p);
      }
      if(page>=result.last_page!)break;
    }

    for(const p of templates){
      // Select only the blank native front-view SVG for the approved SKU.
      const res=await fetch("https://api.printify.com/v1/shops/"+shopId+
        "/products/"+p.id+".json",{
        headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        next:{revalidate:1800},signal:AbortSignal.timeout(12000),
      });
      if(!res.ok)continue;
      const product=await res.json() as ShopProduct;
      if(photoRequested){
        // Only real Printify photographic mockups explicitly linked to the
        // selected SKU. Never recolor a catalog image or use an image from
        // another color/size; exact association is given by variant_ids.
        const matching=product.images
          ?.filter(m=>m.variant_ids?.includes(id)&&m.position==="front")
          .find(m=>{
            if(typeof m.src!=="string")return false;
            try{
              const image=new URL(m.src);
              return image.protocol==="https:"&&
                image.hostname==="images.printify.com"&&
                /\.(?:jpe?g|png|webp)$/i.test(image.pathname);
            }catch{return false;}
          });
        if(!matching?.src)continue;
        return NextResponse.json({
          src:matching.src,exact:true,variantId:id,position:"front",
        },{headers:cacheHeaders});
      }
      const file=product.views?.filter(v=>v.position==="front")
        .flatMap(v=>v.files||[])
        .find(v=>v.variant_ids?.includes(id)&&typeof v.src==="string");
      if(!file?.src)continue;
      let parsed:URL;
      try{parsed=new URL(file.src);}catch{continue;}
      if(parsed.protocol!=="https:"||parsed.hostname!=="images.printify.com"||
        !parsed.pathname.endsWith(".svg"))continue;

      if(svgRequested){
        const asset=await fetch(parsed.toString(),{
          next:{revalidate:1800},signal:AbortSignal.timeout(12000),
        });
        if(!asset.ok)continue;
        const source=await asset.text();
        if(!source.trimStart().startsWith("<svg")||source.length>200000)continue;
        const variant=product.variants?.find(v=>v.id===id);
        const colorOption=product.options?.find(o=>
          o.type==="color"||/color/i.test(o.name||""));
        const supplierColor=colorOption?.values
          ?.find(value=>variant?.options?.includes(value.id||0))
          ?.colors?.find(value=>/^#[0-9a-fA-F]{6}$/.test(value));
        const selectedLabel=approved.option.split(" / ").slice(1).join(" / ");
        const fabricColor=supplierColor||colorSwatchColor(selectedLabel);
        // Native Printify blank template has the shirt fabric as its own
        // <g id="color_first" ... fill="#fff">. Change that single fill;
        // all collars, shadows, stitching and the transparent background
        // remain unchanged. Never recolor the complete image.
        const pattern=/(<g\b[^>]*\bid="color_first"[^>]*\bfill=")#[0-9a-fA-F]{3,8}(")/;
        if(!pattern.test(source))continue;
        let svg=source.replace(pattern,(_m,start:string,end:string)=>
          start+fabricColor+end);
        if(url.searchParams.get("area")!=="0"){
          // The PRINTIFY template includes the actual front rectangle,
          // hidden until shown in Product Creator. Reveal it rather than
          // guessing a CSS position/size.
          svg=svg.replace(
            /(<svg\b[^>]*\bid="placeholder_front"[^>]*\bvisibility=")hidden(")/,
            "$1visible$2");
        }
        return new Response(svg,{status:200,headers:{
          ...cacheHeaders,"Content-Type":"image/svg+xml; charset=utf-8",
        }});
      }

      // The SVG itself is the native supplier shirt outline, colored only
      // on the official fabric group with the exact front print area.
      return NextResponse.json({
        src:"/api/shirt-variant-preview?variantId="+id+"&format=svg",
        exact:true,position:"front",hasPrintArea:true,
      },{headers:cacheHeaders});
    }
    return unavailable();
  }catch{
    return unavailable();
  }
}
