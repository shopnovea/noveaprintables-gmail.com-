import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

/** Production storefront's public, cost-free projection of NOVÉA's
 * owner-quoted replacement styles. Never returns manufacturing cost,
 * shipping charge, provider ID, Printify shop templates, or any tokens.
 * Storefront discovery is not an authorization for Stripe checkout.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"public, s-maxage=240, stale-while-revalidate=600"};
const missingHeaders={"Cache-Control":"private, no-store"};
type Row={blueprintId:number;title:string;category:string;brand:string;
  image:string;priceFromCents:number|null;quotedOptions:number};
export async function GET(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return NextResponse.json({available:false,items:[]},{headers:missingHeaders});
  try{
    const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await admin.storage.from("customer-artwork")
      .download("internal/owner-pricing/expansion-288.json");
    if(error||!data)return NextResponse.json({available:false,items:[]},{headers:missingHeaders});
    const src=JSON.parse(await data.text()) as {
      kind?:string;checkoutApproved?:boolean;
      items?:Array<{blueprintId:number;title:string;category:string;brand:string;image:string}>;
      priceReviews?:Record<string,{status:string;samples?:Array<{proposedRetailCents:number}>}>;
    };
    if(src.kind!=="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"||
       src.checkoutApproved!==false||!Array.isArray(src.items)||
       src.items.length!==288||!src.priceReviews){
      return NextResponse.json({available:false,items:[]},{headers:missingHeaders});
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
    return NextResponse.json({available:true,items,checkoutApproved:false},{headers});
  }catch{
    return NextResponse.json({available:false,items:[]},{headers:missingHeaders});
  }
}
