import "server-only";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../../lib/printify";
import {resolveBabyKidsVariant} from "../../../../lib/baby-kids-variant-resolver";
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
 const raw=new URL(request.url).searchParams.get("variantId");
 if(!raw||!/^[1-9][0-9]{1,8}$/.test(raw))
   return NextResponse.json({src:null,exact:false},{headers});
 const variantId=Number(raw);
 try{
  const approved=await resolveBabyKidsVariant(variantId);
  if(!approved)return NextResponse.json({src:null,exact:false},{headers});
  const {token,shopId}=getPrintifyConfig();
  const prefix="NOVÉA INTERNAL BABY KIDS DO NOT PRINT — "+approved.title+
    " — "+approved.blueprintId+"-"+approved.providerId+" — PART ";
  let picked:ShopProduct|null=null;
  for(let page=1;page<=20;page++){
   const response=await fetch("https://api.printify.com/v1/shops/"+
     shopId+"/products.json?page="+page+"&limit=50",{
       headers:{Authorization:"Bearer "+token,Accept:"application/json"},
       next:{revalidate:300},signal:AbortSignal.timeout(12000),
     });
   if(!response.ok)break;
   const data=await response.json() as List;
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))break;
   const matches=data.data.filter(p=>p.visible===false&&
     p.title?.startsWith(prefix)&&p.blueprint_id===approved.blueprintId&&
     p.print_provider_id===approved.providerId&&
     p.variants?.some(v=>v.id===variantId&&v.is_enabled===true));
   if(matches.length!==0){
      if(matches.length!==1||picked)return NextResponse.json({src:null,exact:false},{headers});
      picked=matches[0];
   }
   if(page>=data.last_page!)break;
  }
  if(!picked?.id)return NextResponse.json({src:null,exact:false},{headers});
  const response=await fetch("https://api.printify.com/v1/shops/"+
    shopId+"/products/"+encodeURIComponent(picked.id)+".json",{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    next:{revalidate:300},signal:AbortSignal.timeout(12000),
  });
  if(!response.ok)return NextResponse.json({src:null,exact:false},{headers});
  const detail=await response.json() as ShopProduct;
  if(detail.id!==picked.id||detail.visible!==false||
    detail.blueprint_id!==approved.blueprintId||
    detail.print_provider_id!==approved.providerId||
    !detail.title?.startsWith(prefix))return NextResponse.json({src:null,exact:false},{headers});
  const options=(detail.views??[])
    .filter(v=>/^(?:front|front_dtg|front_dtf|dtf_f|front_left_chest|left_chest)$/i
      .test(v.position??""))
    .flatMap(v=>v.files??[])
    .filter(f=>f.variant_ids?.includes(variantId)&&
       typeof f.src==="string"&&isSupplierImage(f.src))
    .sort((a,b)=>/\.(?:png|jpe?g|webp)$/i.test(a.src??"")?-1:
      /\.(?:png|jpe?g|webp)$/i.test(b.src??"")?1:0);
  if(!options[0]?.src)return NextResponse.json({src:null,exact:false},{headers});
  return NextResponse.json({variantId,src:options[0].src,exact:true,
    viewType:/\.svg$/i.test(options[0].src)?"Printify native blank view":
      "Printify supplier product photo"},{headers});
 }catch{return NextResponse.json({src:null,exact:false},{headers});}
}
