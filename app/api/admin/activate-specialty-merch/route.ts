import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {specialtySaleSkus} from "../../../../lib/specialty-sale";
import {SPECIALTY_CATALOG} from "../../../../lib/specialty-catalog";
import {getApprovedMerchCatalog} from "../../../../lib/keepsake-approved-merch";
import {KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";

export const runtime="nodejs";export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const json=(v:object,status=200)=>NextResponse.json(v,{headers,status});
/** Owner-only registration. No Stripe calls, Printify product writes,
 * manufacturing authorization or customer payments. Live checkout separately
 * requires a fresh, exact supplier and shipping cost validation. */
export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!service||!owner||!bearer)return json({error:"Owner login required."},401);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(bearer);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
    return json({error:"Only the NOVÉA owner can activate product prices."},403);
  const body=await request.json().catch(()=>null);
  if(body?.confirmed!==true||body?.expectedStyles!==14||body?.expectedVariants!==67||
     body?.sameArtworkBothSides!==true||body?.engravingMonochromeAcknowledged!==true)
    return json({error:"Confirm the 14 style prices, both-sided artwork and engraving limits."},400);
  const skus=specialtySaleSkus().filter(s=>s.title!=="Two-Sided Ceramic Ornament");
  const titles=[...new Set(skus.map(x=>x.title))];
  const codes=new Set(skus.map(x=>x.variantId));
  const old=new Set(getApprovedMerchCatalog().map(x=>x.variantId));
  if(skus.length!==67||titles.length!==14||codes.size!==67||
    SPECIALTY_CATALOG.filter(p=>p.title!=="Two-Sided Ceramic Ornament").length!==14||skus.some(x=>old.has(x.variantId))||
    titles.some(t=>!SPECIALTY_CATALOG.some(p=>p.title===t)))
    return json({error:"Supplier variant coverage needs review. No styles activated."},409);
  const details=titles.map(title=>{
    const subset=skus.filter(x=>x.title===title);
    return {title,category:SPECIALTY_CATALOG.find(p=>p.title===title)!.category,
      minItemPrice:Math.min(...subset.map(x=>x.itemPriceCents))};
  });
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products")
    .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mouse?.seller_id)return json({error:"Store seller record not found."},503);
  const {data:existing,error:listingError}=await db.from("products")
    .select("id,title,price,status").eq("seller_id",mouse.seller_id).in("title",titles);
  if(listingError||!existing)return json({error:"Could not inspect existing product registrations."},503);
  if(details.some(x=>{
    const matches=existing.filter(z=>z.title===x.title);
    return matches.length>1||(matches.length===1&&
      (matches[0].status!=="active"||
      Math.round(Number(matches[0].price)*100)!==x.minItemPrice));
  }))return json({error:"Existing product registration or price conflict. No changes made."},409);
  const missing=details.filter(x=>!existing.some(p=>p.title===x.title));
  if(missing.length){
    const rows=missing.map(x=>({seller_id:mouse.seller_id,
      title:x.title,category:x.category,price:x.minItemPrice/100,status:"active"}));
    const {data:created,error:insertError}=await db.from("products")
      .insert(rows).select("id,title");
    if(insertError||created?.length!==rows.length)
      return json({error:"Registration was interrupted. Check store records before retrying.",
        code:insertError?.code??"incomplete_registration"},503);
  }
  const {data:final,error:finalError}=await db.from("products")
    .select("id,title,price,status").eq("seller_id",mouse.seller_id).in("title",titles);
  if(finalError||final?.length!==14||details.some(x=>!final.some(y=>
    y.title===x.title&&y.status==="active"&&
    Math.round(Number(y.price)*100)===x.minItemPrice)))
    return json({error:"Final registration needs reconciliation."},503);
  return json({success:true,activatedStyles:14,eligibleVariants:67,
    registered:missing.length,alreadyActive:14-missing.length,
    customerPaymentsCreated:0,printifyOrdersCreated:0,
    manufacturingAuthorized:false,fulfillment:"manual approval only",
    note:"Each checkout revalidates live supplier prices, artwork, US shipping and availability."});
}
