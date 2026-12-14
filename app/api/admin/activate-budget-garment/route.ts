import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getFulfillmentMode,getKeepsakeMode,KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";
import {BUDGET_GARMENT_ROWS,privateBudgetGarmentSku,
 verifyBudgetGarment} from "../../../../lib/budget-garment-sale";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const headers={"Cache-Control":"private, no-store"};
const reply=(value:object,status=200)=>NextResponse.json(value,{status,headers});
/** Owner must expressly authorize each exact retail total. The route never
 * publishes products on Printify, orders anything, contacts Stripe, or
 * changes prices/categories/identities of existing unrelated seller rows.
 */
export async function POST(request:Request){
 const input=await request.json().catch(()=>null);
 const row=BUDGET_GARMENT_ROWS.find(x=>x.variantId===input?.variantId);
 if(!row||input?.confirmed!=="approve_exact_budget_garment_for_live_sale"||
   input?.priceCents!==row.retailCents||
   input?.title!==row.title)
  return reply({status:"HOLD",reason:"Explicit owner approval of exact product and shipping-included retail is required."},400);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!service||!email||!bearer)
  return reply({title:row.title,status:"HOLD",reason:"NOVÉA owner login and seller configuration required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(bearer);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==email)
  return reply({title:row.title,status:"HOLD",reason:"Only the verified NOVÉA owner may activate retail prices."},403);
 if(process.env.NOVEA_BUDGET_GARMENTS_FOR_SALE!=="true"||
   process.env.MERCH_CHECKOUT_ENABLED!=="true"||
   getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
   !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_")||
   !process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_")&&
   !process.env.STRIPE_SECRET_KEY?.startsWith("rk_live_"))
  return reply({title:row.title,status:"HOLD",
   reason:"Verified live retail/Stripe/manual fulfillment configuration is not yet released."},409);
 try{
  const sku=privateBudgetGarmentSku(row.variantId);
  if(!sku)throw Error("One exact verified cost/price SKU is required.");
  const checked=await verifyBudgetGarment(sku);
  if(!checked.verified||checked.variantId!==row.variantId)
   throw Error("Current Printify manufacture, U.S. shipping or front-only layout could not be confirmed.");
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products")
   .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mouse?.seller_id)
   throw Error("Verified NOVÉA seller reference is missing.");
  const {data:existing,error:readError}=await db.from("products")
   .select("id,title,status,price,category").eq("seller_id",mouse.seller_id)
   .eq("title",row.title).limit(3);
  if(readError||!existing||existing.length>1)
   throw Error("Seller record lookup ambiguous; no changes made.");
  const baseCents=row.retailCents-row.shippingCents;
  if(existing.length===1){
   const old=existing[0];
   if(old.category!==row.category||
     Math.round(Number(old.price)*100)!==baseCents||
     !["active","draft"].includes(old.status))
    throw Error("Existing listing has a different price, category or status. Do not overwrite.");
   if(old.status==="active")
    return reply({title:row.title,status:"ALREADY_ACTIVE_LIVE_SUPPLIER_VERIFIED",
     option:row.option,retailCents:row.retailCents,
     variantId:row.variantId,noPayment:true,noSupplierOrders:true});
   const {data:updated,error:writeError}=await db.from("products")
    .update({status:"active"}).eq("id",old.id).eq("seller_id",mouse.seller_id)
    .eq("status","draft").eq("price",baseCents/100)
    .select("id,status").maybeSingle();
   if(writeError||updated?.status!=="active")
    throw Error("Existing matching draft activation could not be confirmed.");
   return reply({title:row.title,status:"ACTIVATED_LIVE_CHECKOUT_GATED",
    option:row.option,retailCents:row.retailCents,
    variantId:row.variantId,noPayment:true,noSupplierOrders:true});
  }
  const {data:created,error:createError}=await db.from("products")
   .insert({seller_id:mouse.seller_id,title:row.title,category:row.category,
     price:baseCents/100,status:"active"})
   .select("id,title,status").maybeSingle();
  if(createError||created?.status!=="active"||created.title!==row.title)
   throw Error("Could not confirm new active seller listing.");
  return reply({title:row.title,status:"ACTIVATED_LIVE_CHECKOUT_GATED",
   option:row.option,retailCents:row.retailCents,
   variantId:row.variantId,noPayment:true,noSupplierOrders:true,
   note:"Customer checkout still re-verifies the exact approved variant. No order, payment or manufacturing is created by seller activation."});
 }catch(error){
  return reply({title:row.title,status:"HOLD_NO_LIVE_GARMENT_REGISTRATION",
   reason:error instanceof Error?error.message.slice(0,220):
     "Exact current U.S. supplier or seller price unavailable.",
   noPayment:true,noSupplierOrders:true},409);
 }
}
