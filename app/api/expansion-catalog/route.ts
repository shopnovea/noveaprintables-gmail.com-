import "server-only";
import {NextResponse} from "next/server";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {NOV_OWNER_AUDIT_STYLE_QUOTES} from "../../../lib/nov-owner-audit-price-summaries";

/** Production storefront's public, cost-free projection of NOVÉA's
 * owner-quoted replacement styles. Never returns manufacturing cost,
 * shipping charge, provider ID, Printify shop templates, or any tokens.
 * Storefront discovery is not an authorization for Stripe checkout.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"public, s-maxage=240, stale-while-revalidate=600"};
const missingHeaders={"Cache-Control":"private, no-store"};
const fallbackQuotes=new Map(NOV_OWNER_AUDIT_STYLE_QUOTES.map(q=>[q.blueprintId,q]));
const fallbackItems:Row[]=NOV_PUBLIC_288_STYLES.map(p=>{
  const q=fallbackQuotes.get(p.blueprintId);
  return {
    blueprintId:p.blueprintId,
    title:p.title,category:p.category,brand:p.brand,image:p.image,
    priceFromCents:q?.retailCents??null,
    quotedOptions:q?.quotedSkuCount??0
  };
});
function fallback(){
  // The owner has already supplied product-level quoted prices for the
  // catalog. Publish those even if the optional private per-SKU snapshot
  // has not synced yet. Never claim those summaries authorize checkout.
  return NextResponse.json({
    available:true,source:"fixed-audit-summary",
    exactSupplierSnapshotAvailable:false,
    items:fallbackItems,checkoutApproved:false
  },{headers:missingHeaders});
}

type Row={blueprintId:number;title:string;category:string;brand:string;
  image:string;priceFromCents:number|null;quotedOptions:number};
/** Allow recovered options to join the regular public storefront; this is
 * a read from private storage, never a live Printify call per shop page.
 */
async function recovered(admin:SupabaseClient){
  try{
    const {data,error}=await admin.storage.from("novea-private-pricing")
      .download("internal/owner-pricing/auto-recovered-288.json");
    if(error||!data)return fallback();
    const src=JSON.parse(await data.text()) as {
      kind?:string;items?:Array<{blueprintId:number;title:string;
        category:string;brand:string;image:string}>;
      priceReviews?:Record<string,{status:string;samples?:Array<{proposedRetailCents:number}>}>;
    };
    if(src.kind!=="NOVEA_AUTO_RECOVERED_EXACT_COST"||
       !Array.isArray(src.items)||!src.priceReviews)return fallback();
    const all=new Map(fallbackItems.map(p=>[p.blueprintId,p]));
    for(const item of src.items){
      if(!Number.isSafeInteger(item.blueprintId)||item.blueprintId<1||
         typeof item.title!=="string"||!item.title.trim())continue;
      const review=src.priceReviews[String(item.blueprintId)];
      const prices=(review?.status==="PRICE_PROPOSAL_READY"&&
        Array.isArray(review.samples)?review.samples:[]).filter(x=>
        Number.isSafeInteger(x.proposedRetailCents)&&
        x.proposedRetailCents>=599&&x.proposedRetailCents%100===99);
      if(!prices.length)continue;
      const original=all.get(item.blueprintId);
      all.set(item.blueprintId,{
        blueprintId:item.blueprintId,title:item.title,
        category:original?.category??item.category??"Accessories",
        brand:original?.brand??item.brand??"",
        image:original?.image??item.image??"",
        priceFromCents:Math.min(...prices.map(x=>x.proposedRetailCents)),
        quotedOptions:prices.length
      });
    }
    return NextResponse.json({available:true,source:"recovered-supplier",
      exactSupplierSnapshotAvailable:true,items:[...all.values()],
      checkoutApproved:false},{headers});
  }catch{return fallback();}
}
export async function GET(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return fallback();
  try{
    const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await admin.storage.from("novea-private-pricing")
      .download("internal/owner-pricing/expansion-288.json");
    if(error||!data)return recovered(admin);
    const src=JSON.parse(await data.text()) as {
      kind?:string;checkoutApproved?:boolean;
      items?:Array<{blueprintId:number;title:string;category:string;brand:string;image:string}>;
      priceReviews?:Record<string,{status:string;samples?:Array<{proposedRetailCents:number}>}>;
    };
    if(src.kind!=="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"||
       src.checkoutApproved!==false||!Array.isArray(src.items)||
       src.items.length!==288||!src.priceReviews){
      return fallback();
    }
    const seen=new Set<number>(),items:Row[]=[];
    for(const p of src.items){
      if(!Number.isSafeInteger(p.blueprintId)||p.blueprintId<=0||
         seen.has(p.blueprintId)||typeof p.title!=="string"||
         !p.title.trim())continue;
      seen.add(p.blueprintId);
      const review=src.priceReviews[String(p.blueprintId)];
      const options=(review?.status==="PRICE_PROPOSAL_READY"&&
        Array.isArray(review.samples)?review.samples:[]).filter(s=>
        Number.isSafeInteger(s.proposedRetailCents)&&
        s.proposedRetailCents>=99&&s.proposedRetailCents<=50000&&
        s.proposedRetailCents%100===99);
      items.push({
        blueprintId:p.blueprintId,title:p.title.slice(0,160),
        category:typeof p.category==="string"?p.category.slice(0,100):"Accessories",
        brand:typeof p.brand==="string"?p.brand.slice(0,90):"",
        image:typeof p.image==="string"&&
          /^https:\/\/images\.printify\.com\//.test(p.image)?p.image:"",
        priceFromCents:options.length?Math.min(...options.map(s=>s.proposedRetailCents)):null,
        quotedOptions:options.length
      });
    }
    return NextResponse.json({available:true,source:"exact-supplier",exactSupplierSnapshotAvailable:true,items,checkoutApproved:false},{headers});
  }catch{
    return fallback();
  }
}
