import { NextResponse } from "next/server";
import { additionalApprovedVariant } from "../../../lib/additional-approved-merch";
import { getPrintifyConfig } from "../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const cacheHeaders = { "Cache-Control": "public, max-age=0, s-maxage=1800, stale-while-revalidate=3600" };
const shirtStyles = new Set([
  "Classic Crew Neck",
  "Premium Crew Neck",
  "Premium V-Neck",
  "Classic Women's V-Neck",
]);

type ProductView = {
  position?: string;
  files?: Array<{src?:string;variant_ids?:number[]}>;
};
type ShopProduct = {
  id?:string;
  title?:string;
  visible?:boolean;
  blueprint_id?:number;
  print_provider_id?:number;
  variants?:Array<{id?:number}>;
  views?:ProductView[];
};
type ListResponse = {data?:ShopProduct[];last_page?:number};

/**
 * Supplier-provided BLANK shirt views only.
 * No placeholder artwork or internal template image is exposed.
 * This is read-only and never creates a product, order, or payment.
 */
export async function GET(request:Request) {
  const rawId = new URL(request.url).searchParams.get("variantId");
  const id = rawId && /^[1-9][0-9]{1,8}$/.test(rawId) ? Number(rawId) : 0;
  const approved = id ? additionalApprovedVariant(id) : null;
  if (!approved || !shirtStyles.has(approved.title))
    return NextResponse.json({src:null},{status:404,headers:cacheHeaders});

  try {
    const {token,shopId}=getPrintifyConfig();
    const prefixA="NOVÉA INTERNAL TEMPLATE — "+approved.title;
    const prefixB="NOVÉA INTERNAL UNPRICED DO NOT PRINT — "+approved.title;
    const matches:ShopProduct[]=[];
    for(let page=1;page<=10;page++){
      const url="https://api.printify.com/v1/shops/"+shopId+
        "/products.json?page="+page+"&limit=50";
      const res=await fetch(url,{
        headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        next:{revalidate:1800},
        signal:AbortSignal.timeout(12000),
      });
      if(!res.ok)throw new Error("Supplier lookup unavailable.");
      const body=await res.json() as ListResponse;
      if(!Array.isArray(body.data)||!Number.isSafeInteger(body.last_page))
        throw new Error("Supplier catalog response is invalid.");
      for(const p of body.data){
        if(p.visible===false &&
          p.blueprint_id===approved.blueprintId &&
          p.print_provider_id===approved.providerId &&
          (p.title?.startsWith(prefixA)||p.title?.startsWith(prefixB)) &&
          p.variants?.some(v=>v.id===id) && p.id)
          matches.push(p);
      }
      if(page>=body.last_page!)break;
    }
    for(const p of matches){
      // Some shop listing responses omit blank views. Fetch details only for
      // the matching hidden template, never for unrelated shop products.
      const detail=await fetch("https://api.printify.com/v1/shops/"+shopId+
        "/products/"+p.id+".json",{
        headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        next:{revalidate:1800},signal:AbortSignal.timeout(12000),
      });
      if(!detail.ok)continue;
      const product=await detail.json() as ShopProduct;
      const file=product.views?.filter(v=>v.position==="front")
        .flatMap(v=>v.files||[])
        .find(v=>v.variant_ids?.includes(id)&&typeof v.src==="string");
      if(!file?.src)continue;
      let parsed:URL;
      try{parsed=new URL(file.src);}catch{continue;}
      if(parsed.protocol!=="https:"||parsed.hostname!=="images.printify.com")
        continue;
      if(new URL(request.url).searchParams.get("inspect")==="1"){
        const asset=await fetch(parsed.toString(),{signal:AbortSignal.timeout(8000)});
        const markup=asset.ok?await asset.text():"";
        return NextResponse.json({src:parsed.toString(),exact:true,contentType:asset.headers.get("content-type"),
          length:markup.length,head:markup.slice(0,3600)},{headers:{"Cache-Control":"no-store"}});
      }
      return NextResponse.json({src:parsed.toString(),exact:true,position:"front"},{headers:cacheHeaders});
    }
    return NextResponse.json({src:null,exact:false},{headers:cacheHeaders});
  }catch{
    // Do not show customers hidden template IDs or supplier internals.
    return NextResponse.json({src:null,exact:false},{headers:cacheHeaders});
  }
}
