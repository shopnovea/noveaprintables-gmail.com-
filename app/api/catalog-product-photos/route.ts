import {NextResponse} from "next/server";
import {VISIBLE_SELECTED_NEW_ARRIVALS} from "../../../lib/selected-new-arrivals";
import {PRODUCT_EXPANSION_PREVIEWS} from "../../../lib/product-expansion-previews";
import {EXTRA_OWNER_PREVIEWS} from "../../../lib/extra-owner-product-previews";
import {SPECIALTY_CATALOG} from "../../../lib/specialty-catalog";
import {EXPANSION_SELLABLE_OPTIONS} from "../../../lib/expansion-sellable-options";
import {NEXT_SCREEN_11_CANDIDATES} from "../../../lib/next-screen-11-candidates";
import {FINAL_SIX_OPTIONS} from "../../../lib/final-six-options";
import {PHONE_CASE_OPTIONS} from "../../../lib/phone-case-options";
import {UNPRICED_SUPPLIER_CANDIDATES} from "../../../lib/keepsake-unpriced-supplier-candidates";
import {additionalApprovedStyles} from "../../../lib/additional-approved-merch";
import {SIMPLE_PROFIT_MAKERS} from "../../../lib/simple-profit-makers";
import {getPrintifyConfig} from "../../../lib/printify";
import {realPhotosOnly} from "../../../lib/real-photos";
export const maxDuration=60;

export const runtime="nodejs";
export const dynamic="force-dynamic";

// All source records are NOVÉA's selected products. The mapping is not a
// checkout allowlist and exposes no hidden Printify shop/product information.
const approvedSources=[
  ...VISIBLE_SELECTED_NEW_ARRIVALS,
  ...PRODUCT_EXPANSION_PREVIEWS,
  ...EXTRA_OWNER_PREVIEWS,
  ...SPECIALTY_CATALOG,
  ...EXPANSION_SELLABLE_OPTIONS,
  ...NEXT_SCREEN_11_CANDIDATES,
  ...FINAL_SIX_OPTIONS,
  ...PHONE_CASE_OPTIONS,
  ...UNPRICED_SUPPLIER_CANDIDATES,
  ...additionalApprovedStyles(),
  ...SIMPLE_PROFIT_MAKERS,
  {title:"Personalized Mouse Pad",blueprintId:608},
];
const blueprints=new Map<string,number>();
const conflicts=new Set<string>();
for(const item of approvedSources){
  if(!item.blueprintId)continue;
  const previous=blueprints.get(item.title);
  if(previous!==undefined&&previous!==item.blueprintId)
    conflicts.add(item.title);
  else blueprints.set(item.title,item.blueprintId);
}
for(const title of conflicts)blueprints.delete(title);

const headers={"Cache-Control":"public, s-maxage=86400, stale-while-revalidate=604800"};
type Blueprint={id?:number;images?:string[]};

/** Source and order: Printify GET /v1/catalog/blueprints/{id}.json images[].
 * Use the supplier's own ordered gallery, no fake views, recoloring, random
 * mixing of product styles, or sorting URLs alphabetically. This read-only
 * route cannot place orders, manufacture, list products, or expose costs.
 */
export async function GET(request:Request){
  const title=new URL(request.url).searchParams.get("title")??"";
  if(title.length>125)return NextResponse.json({error:"Invalid product title"},{status:400});
  const blueprintId=blueprints.get(title);
  if(!blueprintId)return NextResponse.json({images:[],source:"unavailable"},{headers});
  try{
    const {token}=getPrintifyConfig();
    const response=await fetch(
      "https://api.printify.com/v1/catalog/blueprints/"+blueprintId+".json",{
      headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      next:{revalidate:86400},signal:AbortSignal.timeout(13000),
    });
    if(!response.ok)throw new Error("Supplier gallery unavailable");
    const catalog=await response.json() as Blueprint;
    if(catalog.id!==blueprintId||!Array.isArray(catalog.images))
      throw new Error("Unexpected supplier gallery");
    const seen=new Set<string>();
    const images=catalog.images.filter(url=>{
      if(typeof url!=="string")return false;
      try{
        const parsed=new URL(url);
        if(parsed.protocol!=="https:"||
          parsed.hostname!=="images.printify.com"||seen.has(url))return false;
        seen.add(url);
        return true;
      }catch{return false;}
    }).slice(0,30);
    const real=(await realPhotosOnly(images)).slice(0,24);
    return NextResponse.json({images:real,source:"printify-catalog",blueprintId},{
      headers,
    });
  }catch{
    return NextResponse.json({images:[],source:"unavailable"},{headers});
  }
}
