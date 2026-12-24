import "server-only";
import {NextResponse} from "next/server";

import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {NOV_OWNER_AUDIT_STYLE_QUOTES} from "../../../lib/nov-owner-audit-price-summaries";
import {hiddenProductIds} from "../../../lib/auto-hidden";
import {isHiddenTitle} from "../../../lib/hidden-products";
import {isNoFreeShippingTitle,expansionShopPriceFrom} from "../../../lib/novea-expansion-sale";
/** Owner-hidden + automatically hidden products, refreshed on every request. */
let HIDDEN=new Set<number>();

/** Production storefront's public, cost-free projection of NOVÉA's
 * owner-quoted replacement styles. Never returns manufacturing cost,
 * shipping charge, provider ID, Printify shop templates, or any tokens.
 * Storefront discovery is not an authorization for Stripe checkout.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"public, s-maxage=60, stale-while-revalidate=60"};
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
    items:fallbackItems.filter(x=>!HIDDEN.has(x.blueprintId)&&!isHiddenTitle(x.title)),hiddenIds:[...HIDDEN],checkoutApproved:false
  },{headers:missingHeaders});
}

type Row={blueprintId:number;title:string;category:string;brand:string;
  image:string;priceFromCents:number|null;quotedOptions:number;priceVaries?:boolean};
async function currentPrivatePricing(path:string):Promise<unknown|null>{
  const root=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!root||!key)return null;
  const safe=path.split("/").map(encodeURIComponent).join("/");
  const url=root.replace(/\/$/,"")+
    "/storage/v1/object/authenticated/novea-private-pricing/"+
    safe+"?catalog_revision="+Date.now()+"-"+Math.random().toString(36).slice(2);
  try{
    const response=await fetch(url,{method:"GET",headers:{
      apikey:key,Authorization:"Bearer "+key,"Cache-Control":"no-cache"
    },cache:"no-store",signal:AbortSignal.timeout(13000)});
    return response.ok?await response.json():null;
  }catch{return null;}
}
/** Allow recovered options to join the regular public storefront; this is
 * a read from private storage, never a live Printify call per shop page.
 */
async function recoveredRows(path="internal/owner-pricing/auto-recovered-288.json",kind="NOVEA_AUTO_RECOVERED_EXACT_COST"):Promise<Row[]|null>{
  try{
    const raw=await currentPrivatePricing(path);
    if(!raw)return null;
    const src=raw as {
      kind?:string;checkoutApproved?:boolean;
      items?:Array<{blueprintId:number;title:string;
        category:string;brand:string;image:string}>;
      priceReviews?:Record<string,{status:string;samples?:Array<{proposedRetailCents:number}>}>;
    };
    if(src.kind!==kind||
       src.checkoutApproved!==false||!Array.isArray(src.items)||
       !src.priceReviews)return null;
    const result:Row[]=[];
    const seen=new Set<number>();
    for(const item of src.items){
      if(!Number.isSafeInteger(item.blueprintId)||item.blueprintId<1||
         seen.has(item.blueprintId)||typeof item.title!=="string"||
         !item.title.trim())continue;
      seen.add(item.blueprintId);
      const review=src.priceReviews[String(item.blueprintId)];
      const prices=(review?.status==="PRICE_PROPOSAL_READY"&&
        Array.isArray(review.samples)?review.samples:[]).filter(x=>
          Number.isSafeInteger(x.proposedRetailCents)&&
          x.proposedRetailCents>=599&&x.proposedRetailCents<=50000&&
          x.proposedRetailCents%100===99);
      if(!prices.length)continue;
      result.push({
        blueprintId:item.blueprintId,title:item.title.slice(0,160),
        category:typeof item.category==="string"?item.category.slice(0,100):"Accessories",
        brand:typeof item.brand==="string"?item.brand.slice(0,90):"",
        image:typeof item.image==="string"&&
          /^https:\/\/images\.printify\.com\//.test(item.image)?item.image:"",
        priceFromCents:Math.min(...prices.map(x=>x.proposedRetailCents)),
        priceVaries:new Set(prices.map(x=>x.proposedRetailCents)).size>1,
        quotedOptions:prices.length
      });
    }
    return result;
  }catch{return null;}
}
async function recoveredResponse(){
  const rows=await recoveredRows();
  if(!rows)return fallback();
  const all=new Map(fallbackItems.map(p=>[p.blueprintId,p]));
  for(const item of rows){
    const original=all.get(item.blueprintId);
    if(original&&original.title!==item.title)continue;
    all.set(item.blueprintId,{
      ...item,category:original?.category??item.category,
      brand:original?.brand??item.brand,image:original?.image||item.image
    });
  }
  // Owner 12/24: products added in Management → Add new products.
  for(const row of (await recoveredRows("internal/owner-pricing/owner-added.json","NOVEA_OWNER_ADDED"))??[])
    if(!all.has(row.blueprintId)&&![...all.values()].some(x=>x.title.toLowerCase()===row.title.toLowerCase()))all.set(row.blueprintId,row);
  for(const [id,row] of all){
    if(!isNoFreeShippingTitle(row.title))continue;
    const p=await expansionShopPriceFrom(id).catch(()=>null);
    if(p)all.set(id,{...row,priceFromCents:p.from,priceVaries:p.varies});
  }
  return NextResponse.json({available:true,source:"recovered-supplier",
    exactSupplierSnapshotAvailable:true,items:[...all.values()].filter(x=>!HIDDEN.has(x.blueprintId)&&!isHiddenTitle(x.title)),hiddenIds:[...HIDDEN],
    checkoutApproved:false},{headers});
}
export async function GET(){
  HIDDEN=await hiddenProductIds().catch(()=>HIDDEN);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return fallback();
  try{
    const raw=await currentPrivatePricing("internal/owner-pricing/expansion-288.json");
    if(!raw)return recoveredResponse();
    const src=raw as {
      kind?:string;checkoutApproved?:boolean;
      items?:Array<{blueprintId:number;title:string;category:string;brand:string;image:string}>;
      priceReviews?:Record<string,{status:string;samples?:Array<{proposedRetailCents:number}>}>;
    };
    if(src.kind!=="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"||
       src.checkoutApproved!==false||!Array.isArray(src.items)||
       src.items.length!==288||!src.priceReviews){
      return recoveredResponse();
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
        priceVaries:new Set(options.map(s=>s.proposedRetailCents)).size>1,
        quotedOptions:options.length
      });
    }
    // Owner-synced and server-recovered exact supplier quotes are both part
    // of the same shop. Keep owner's existing fixed retail when it is present;
    // fill gaps or append truly new supplier identities only. Never fabricate
    // a price, drop a visible listing, or contact Printify on shop load.
    const recovered=await recoveredRows();
    const existing=new Map(items.map((item,index)=>[item.blueprintId,index]));
    const existingTitles=new Set(items.map(item=>item.title.toLowerCase()));
    for(const row of recovered??[]){
      const index=existing.get(row.blueprintId);
      if(index!==undefined){
        const owner=items[index];
        if(owner.title===row.title){
          items[index]={...owner,
            priceFromCents:owner.priceFromCents??row.priceFromCents,
            priceVaries:owner.priceFromCents!=null?owner.priceVaries:row.priceVaries,
            quotedOptions:owner.quotedOptions||row.quotedOptions,
            image:owner.image||row.image};
        }
      }else if(!existingTitles.has(row.title.toLowerCase())){
        items.push(row);
        existingTitles.add(row.title.toLowerCase());
      }
    }
    const extra=[...(await recoveredRows("internal/owner-pricing/expansion-106.json","NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"))??[],
      // Owner 12/24: products added in Management → Add new products.
      ...(await recoveredRows("internal/owner-pricing/owner-added.json","NOVEA_OWNER_ADDED"))??[]];
    for(const row of extra){
      if(!existing.has(row.blueprintId)&&!existingTitles.has(row.title.toLowerCase())){
        items.push(row);existing.set(row.blueprintId,items.length-1);existingTitles.add(row.title.toLowerCase());
      }
    }
    // Rugs show the price before shipping (owner 12/23); use checkout's own prices.
    for(let i=0;i<items.length;i++){
      if(!isNoFreeShippingTitle(items[i].title))continue;
      const p=await expansionShopPriceFrom(items[i].blueprintId).catch(()=>null);
      if(p)items[i]={...items[i],priceFromCents:p.from,priceVaries:p.varies};
    }
    return NextResponse.json({available:true,
      source:recovered?"owner-and-recovered-supplier":"exact-supplier",
      exactSupplierSnapshotAvailable:true,items:items.filter(x=>!HIDDEN.has(x.blueprintId)&&!isHiddenTitle(x.title)),hiddenIds:[...HIDDEN],
      checkoutApproved:false},{headers});
  }catch{
    return fallback();
  }
}
