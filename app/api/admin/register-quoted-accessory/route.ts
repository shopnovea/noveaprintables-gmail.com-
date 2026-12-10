import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {KEEPSAKE_PRODUCTS,getKeepsakeMode,getFulfillmentMode} from "../../../../lib/keepsake-config";
import {NEW_EIGHT_CANDIDATES} from "../../../../lib/new-eight-candidates";
import {privateQuoteNewEightSku} from "../../../../lib/next-screen-11-sale";
import {verifyNextScreen11Sku} from "../../../../lib/next-screen-11-verification";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const send=(body:object,status=200)=>NextResponse.json(body,{status,headers});
const ACCESSORY_TITLES=[
 "Sublimation Socks",
 "Classic Dad Cap",
 "Accessory Pouch w T-bottom",
 "Custom Pin Buttons",
 "Cushioned Crew Socks",
 "Poker Playing Cards",
 "Tablet Folio Case"
] as const;

/** Explicit owner-only live NOVÉA listing registration for the seven
 * previously quoted non-apron styles. No Stripe or Printify order is created.
 * This action never changes an existing listing's retail price or category.
 * A public sale also requires the separate production release flag and
 * current availability/checkout supplier revalidation.
 */
export async function POST(request:Request){
 const body=await request.json().catch(()=>null);
 const title=body?.title;
 if(body?.confirmed!=="register_exact_quoted_accessory_for_retail"||
   typeof title!=="string"||
   !(ACCESSORY_TITLES as readonly string[]).includes(title))
  return send({status:"HOLD",error:"Owner confirmation and approved style required."},400);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const jwt=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!service||!email||!jwt)
  return send({status:"HOLD",error:"NOVÉA verified owner account required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(jwt);
 if(error||!user?.email_confirmed_at||
   user.email?.trim().toLowerCase()!==email)
  return send({status:"HOLD",error:"Only the confirmed NOVÉA owner may release merchandise."},403);
 if(getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
   process.env.MERCH_CHECKOUT_ENABLED!=="true"||
   !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"))
  return send({title,status:"HOLD",
   reason:"Live checkout, manual fulfillment, or webhook verification is incomplete."},409);
 const matches=NEW_EIGHT_CANDIDATES.filter(x=>x.title===title);
 if(matches.length!==1||matches[0].title==="Apron (AOP)")
  return send({title,status:"HOLD",reason:"Quoted accessory identity is not unique."},409);
 const row=matches[0];
 const sku=privateQuoteNewEightSku(row.variantId);
 if(!sku||sku.title!==row.title||sku.blueprintId!==row.blueprintId||
   sku.providerId!==row.providerId||
   sku.itemPriceCents!==row.retailCents-sku.estimatedShippingCents)
  return send({title,status:"HOLD",reason:"Verified exact quote identity or selling price is missing."},409);
 const total=sku.itemPriceCents+sku.estimatedShippingCents;
 const fee=Math.ceil(total*.029)+30;
 const holiday=Date.now()>=Date.UTC(2026,9,15)&&
   Date.now()<Date.UTC(2027,0,18)?40:0;
 if(total%100!==99||
   total-sku.productionCostCents-sku.estimatedShippingCents-fee-holiday<500)
  return send({title,status:"HOLD",reason:"Retail margin is below the seasonal $5 contribution minimum."},409);
 try{
  // The fixed supplier, exact catalog variant, printed layout, current US
  // rate, and LIVE hidden shop manufacture cost must all pass NOW.
  const current=await verifyNextScreen11Sku(sku,true);
  if(!current.verified||
    current.productionCostCents>sku.productionCostCents||
    current.usShippingCents>sku.estimatedShippingCents||
    total-current.productionCostCents-current.usShippingCents-fee-holiday<500)
   throw Error("Current manufacturing/shipping/print-area checks did not pass.");
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products")
   .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mouse?.seller_id)throw Error("Verified NOVÉA seller record unavailable.");
  const {data:list,error:readError}=await db.from("products")
   .select("id,title,price,status,category").eq("seller_id",mouse.seller_id)
   .eq("title",title).limit(3);
  if(readError||!list||list.length>1)
   throw Error("Existing product records are duplicated or unavailable.");
  const priceCents=sku.itemPriceCents;
  if(list.length===1){
   const entry=list[0];
   if(!["active","draft"].includes(entry.status)||
      entry.category!==row.category||
      Math.round(Number(entry.price)*100)!==priceCents)
    throw Error("Existing product price, status or category differs; never overwrite.");
   if(entry.status==="active")
    return send({title,status:"ALREADY_ACTIVE_SALE_GATED",
     variantId:sku.variantId,retailCents:total,
     checkoutRequiresCurrentVerification:true,
     noPaymentCreated:true,noPrintifyOrderCreated:true});
   const {data:updated,error:updateError}=await db.from("products")
     .update({status:"active"}).eq("id",entry.id)
     .eq("seller_id",mouse.seller_id).eq("status","draft")
     .select("id,status").maybeSingle();
   if(updateError||updated?.status!=="active")
    throw Error("Unable to confirm activation of the original matching draft.");
   return send({title,status:"ACTIVATED_SALE_GATED",
    variantId:sku.variantId,retailCents:total,
    checkoutRequiresCurrentVerification:true,
    noPaymentCreated:true,noPrintifyOrderCreated:true});
  }
  const {data:created,error:createError}=await db.from("products")
   .insert({seller_id:mouse.seller_id,title,category:row.category,
     price:priceCents/100,status:"active"})
   .select("id,title,status").maybeSingle();
  if(createError||created?.status!=="active"||created.title!==title)
   throw Error("NOVÉA seller refused the active registration.");
  return send({title,status:"ACTIVATED_SALE_GATED",
   variantId:sku.variantId,retailCents:total,
   checkoutRequiresCurrentVerification:true,
   noPaymentCreated:true,noPrintifyOrderCreated:true});
 }catch(e){
  return send({title,status:"HOLD",
   reason:e instanceof Error?e.message.slice(0,210):
    "Current supplier quote or seller registration unavailable.",
   checkoutReleased:false,noPayments:true,noOrders:true},409);
 }
}