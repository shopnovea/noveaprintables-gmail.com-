import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { additionalApprovedStyles, additionalApprovedVariants } from "../../../../lib/additional-approved-merch";
import { getApprovedMerchCatalog } from "../../../../lib/keepsake-approved-merch";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { DRAFT_PRODUCTS } from "../../../../lib/keepsake-draft-products";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers});

/**
 * Owner-only final publication of the 11 additional price-approved styles.
 * Creates/activates only Supabase product listings; never charges, makes
 * Printify templates, submits a supplier order or authorizes manufacturing.
 * Every Stripe request STILL rechecks the current supplier before payment.
 */
export async function POST(request:Request) {
  try {
    const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
    const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if(!owner||!url||!anon||!service||!token)
      return json({error:"Owner authorization is required."},401);
    const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:authError}=await auth.auth.getUser(token);
    if(authError||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
      return json({error:"Only the verified NOVÉA owner can approve merchandise."},403);
    const body=await request.json().catch(()=>null);
    if(body?.confirmed!==true||body?.expectedStyles!==11||body?.expectedVariants!==430)
      return json({error:"Owner approval for 11 styles / 430 exact variants is required."},400);
    const styles=additionalApprovedStyles();
    const variants=additionalApprovedVariants();
    const prior=getApprovedMerchCatalog();
    const ids=new Set(variants.map(x=>x.variantId));
    if(styles.length!==11||variants.length!==430||ids.size!==430||
       prior.length!==50||prior.some(x=>ids.has(x.variantId)))
      return json({error:"Approved catalog changed: no products were published."},409);
    const registrations=styles.map(style=>{
      const list=variants.filter(x=>x.title===style.title);
      const min=Math.min(...list.map(x=>x.priceCents));
      const draft=DRAFT_PRODUCTS.find(x=>x.title===style.title);
      return{title:style.title,category:style.category,min,list,draft};
    });
    if(registrations.some(s=>!s.list.length||!s.draft||s.draft.priceCents!==s.min||
       s.draft.category!==s.category||s.min<100||
       s.list.some(v=>v.blueprintId!==s.list[0].blueprintId||
         v.providerId!==s.list[0].providerId||
         !Number.isSafeInteger(v.priceCents)||v.priceCents<100)))
      return json({error:"Approved pricing or supplier mapping requires review."},409);
    const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:mouse,error:mouseError}=await db.from("products")
      .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
    if(mouseError||!mouse?.seller_id)return json({error:"Store owner cannot be confirmed."},503);
    const titles=registrations.map(x=>x.title);
    const {data:existing,error:queryError}=await db.from("products")
      .select("id,title,price,status").eq("seller_id",mouse.seller_id).in("title",titles);
    if(queryError||!existing)return json({error:"Store listings cannot be inspected."},503);
    if(registrations.some(({title,min})=>{
      const rows=existing.filter(x=>x.title===title);
      return rows.length>1 || (rows.length===1 &&
        (!["draft","active"].includes(rows[0].status) ||
         Math.round(Number(rows[0].price)*100)!==min));
    }))return json({error:"Listing duplicate, price or status conflict. No changes made."},409);
    const missing=registrations.filter(x=>!existing.some(row=>row.title===x.title));
    if(missing.length){
      const {data,error}=await db.from("products").insert(missing.map(x=>({
        seller_id:mouse.seller_id,title:x.title,category:x.category,
        price:x.min/100,status:"active"
      }))).select("id");
      if(error||data?.length!==missing.length)
        return json({error:"Some listings may need reconciliation; no payments were made."},503);
    }
    const drafts=existing.filter(row=>row.status==="draft");
    if(drafts.length){
      const {data,error}=await db.from("products").update({status:"active"})
        .eq("seller_id",mouse.seller_id).in("id",drafts.map(x=>x.id))
        .eq("status","draft").select("id");
      if(error||data?.length!==drafts.length)
        return json({error:"Existing draft activation requires reconciliation."},503);
    }
    const {data:final,error:finalError}=await db.from("products")
      .select("title,status,price").eq("seller_id",mouse.seller_id).in("title",titles);
    if(finalError||final?.length!==11||
       registrations.some(x=>{
         const rows=(final??[]).filter(y=>y.title===x.title);
         return rows.length!==1||rows[0].status!=="active"||
           Math.round(Number(rows[0].price)*100)!==x.min;
       }))
      return json({error:"Publication verification requires reconciliation."},503);
    return json({success:true,additionalStyles:11,additionalVariants:430,
      registered:missing.length,activatedExisting:drafts.length,
      readyForIndividualSupplierChecks:true,printifyOrdersCreated:0,
      paymentsCreated:0,manufacturingAuthorized:false,
      note:"Published owner-approved retail prices. Each specific checkout still fails closed unless its current supplier verification passes."});
  } catch {
    return json({error:"Additional merchandise publication needs review."},503);
  }
}
