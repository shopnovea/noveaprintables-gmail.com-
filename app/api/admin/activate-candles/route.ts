import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {KEEPSAKE_PRODUCTS,getKeepsakeMode,getFulfillmentMode} from "../../../../lib/keepsake-config";
import {SIMPLE_PROFIT_MAKERS} from "../../../../lib/simple-profit-makers";
import {candleSaleSku,candleContributionCents} from "../../../../lib/candle-sale";
import {verifyCandleSupplierSku} from "../../../../lib/candle-supplier-verification";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const reply=(data:object,status=200)=>NextResponse.json(data,{status,
 headers:{"Cache-Control":"private, no-store"}});

/** Owner-only, exactly one verified candle SKU per request.
 * This permits a resumable 11-style release without exceeding Vercel
 * execution limits. No charge, Printify publication or order is created.
 */
export async function POST(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const ownerEmail=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!service||!ownerEmail||!token)
  return reply({status:"HOLD",error:"NOVÉA owner sign-in required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await auth.auth.getUser(token);
 if(authError||!user?.email_confirmed_at||
    user.email?.trim().toLowerCase()!==ownerEmail)
  return reply({status:"HOLD",error:"Owner login could not be verified."},403);
 const body=await request.json().catch(()=>null);
 if(body?.confirmed!=="owner_activate_exact_shipped_candle"||
    !Number.isSafeInteger(body?.variantId)||
    !Number.isSafeInteger(body?.retailCents))
  return reply({status:"HOLD",error:"Owner-approved exact candle variant and price required."},400);
 const sku=candleSaleSku(body.variantId);
 if(!sku||sku.itemPriceCents+sku.estimatedShippingCents!==body.retailCents)
  return reply({status:"HOLD",error:"Candle SKU or retail price is not on the approved list."},409);
 if(getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
    process.env.MERCH_CHECKOUT_ENABLED!=="true"||
    !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_")||
    !(process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_")||
      process.env.STRIPE_SECRET_KEY?.startsWith("rk_live_")))
  return reply({status:"HOLD",error:"Live merchandise checkout, verified webhook, or manual fulfillment readiness is missing."},409);
 const matches=SIMPLE_PROFIT_MAKERS.filter(p=>p.category==="Candles"&&
   p.title===sku.title&&p.variantId===sku.variantId&&
   p.blueprintId===sku.blueprintId&&p.providerId===sku.providerId);
 if(matches.length!==1||
    candleContributionCents(body.retailCents,sku.productionCostCents,
      sku.estimatedShippingCents)<800)
  return reply({status:"HOLD",error:"Exact candle supplier identity or $8 contribution no longer matches owner approval."},409);
 try{
  const fresh=await verifyCandleSupplierSku(sku);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:seller,error:sellerError}=await db.from("products")
    .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(sellerError||!seller?.seller_id)
   throw Error("NOVÉA seller registration record was not found.");
  const {data:existing,error:existingError}=await db.from("products")
    .select("id,title,category,price,status").eq("seller_id",seller.seller_id)
    .eq("title",sku.title).limit(2);
  if(existingError||!existing||existing.length>1)
   throw Error("Duplicate or unavailable seller product records.");
  const row=existing[0];
  if(row&&(row.category!=="Candles"||
     !["draft","active"].includes(row.status)||
     !Number.isFinite(Number(row.price))))
   throw Error("Existing candle record conflicts with exact approved supplier category/status.");
  let operation:"already_active"|"updated"|"registered"="already_active";
  if(!row){
   const {data:created,error:createError}=await db.from("products").insert({
    seller_id:seller.seller_id,title:sku.title,category:"Candles",
    price:sku.itemPriceCents/100,status:"active"
   }).select("id,title,status,price").single();
   if(createError||!created?.id)throw Error("NOVÉA could not register this candle.");
   operation="registered";
  }else if(row.status!=="active"||
      Math.round(Number(row.price)*100)!==sku.itemPriceCents){
   const {data:updated,error:updateError}=await db.from("products")
     .update({price:sku.itemPriceCents/100,status:"active"})
     .eq("id",row.id).eq("title",sku.title).eq("seller_id",seller.seller_id)
     .eq("category","Candles").eq("status",row.status)
     .select("id,price,status").maybeSingle();
   if(updateError||updated?.status!=="active"||
     Math.round(Number(updated.price)*100)!==sku.itemPriceCents)
    throw Error("Approved candle record could not be updated.");
   operation="updated";
  }
  const {data:final,error:finalError}=await db.from("products")
    .select("title,price,status,category").eq("seller_id",seller.seller_id)
    .eq("title",sku.title).limit(2);
  if(finalError||final?.length!==1||final[0].status!=="active"||
    final[0].category!=="Candles"||
    Math.round(Number(final[0].price)*100)!==sku.itemPriceCents)
   throw Error("Final NOVÉA candle registration requires review.");
  return reply({status:"ACTIVE_CHECKOUT_GATED_BY_LIVE_SUPPLIER_CHECK",
   variantId:sku.variantId,title:sku.title,retailCents:body.retailCents,
   manufacturingCostCents:fresh.manufacturingCostCents,
   basicUsShippingCents:fresh.usShippingCents,
   modeledContributionCents:fresh.modeledContributionCents,
   operation,noPayments:true,noPrintifyOrders:true,noManufacturing:true,
   noPrintifyPublication:true});
 }catch(e){
  const message=e instanceof Error?e.message.slice(0,180):"Supplier or seller registration unavailable.";
  console.warn("NOVÉA candle release held",{variantId:sku.variantId,reason:message});
  return reply({status:"HOLD",variantId:sku.variantId,error:message,
    noPayments:true,noPrintifyOrders:true,noManufacturing:true},409);
 }
}
