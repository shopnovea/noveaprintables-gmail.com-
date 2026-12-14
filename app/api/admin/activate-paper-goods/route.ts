import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {KEEPSAKE_PRODUCTS,getKeepsakeMode,getFulfillmentMode} from "../../../../lib/keepsake-config";
import {SIMPLE_PROFIT_MAKERS} from "../../../../lib/simple-profit-makers";
import {PAPER_GOODS_SALE_TITLES,paperGoodsSaleSkus,paperGoodsContributionCents} from "../../../../lib/paper-goods-sale";
import {verifyPaperGoodsSupplierSku} from "../../../../lib/paper-goods-verification";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const send=(data:object,status=200)=>NextResponse.json(data,{status,
 headers:{"Cache-Control":"private, no-store"}});

/** Owner-only shop registration, without Printify orders, publication, cards
 * or artwork changes. Checkout still separately checks the exact supplier.
 * No existing price/category is overwritten; all three are validated
 * before any registration write.
 */
export async function POST(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!service||!email||!token)
  return send({error:"Verified NOVÉA owner account required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:userError}=await auth.auth.getUser(token);
 if(userError||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==email)
  return send({error:"Verified NOVÉA owner required."},403);
 const body=await request.json().catch(()=>null);
 if(body?.confirmed!=="owner_activate_three_exact_shipped_paper_goods"||
   body?.prices?.journal!==2599||body?.prices?.notebook!==2399||
   body?.prices?.poster!==2299)
  return send({error:"Explicit confirmation of $25.99 / $23.99 / $22.99 required."},400);
 if(getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
  process.env.MERCH_CHECKOUT_ENABLED!=="true"||
  !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_")||
  !(process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_")||
    process.env.STRIPE_SECRET_KEY?.startsWith("rk_live_")))
  return send({error:"Merchandise release, verified live webhook and manual fulfillment required."},409);
 const skus=paperGoodsSaleSkus();
 if(skus.length!==3||PAPER_GOODS_SALE_TITLES.length!==3||
  new Set(skus.map(x=>x.variantId)).size!==3)
  return send({error:"Approved three-item allowlist does not match."},409);
 const base=skus.map(sku=>{
  const matches=SIMPLE_PROFIT_MAKERS.filter(p=>p.title===sku.title&&p.variantId===sku.variantId);
  return {sku,product:matches.length===1?matches[0]:null};
 });
 if(base.some(({sku,product})=>!product||
   sku.itemPriceCents+sku.estimatedShippingCents!==(
    sku.variantId===65223?2599:sku.variantId===34240?2399:2299)||
   paperGoodsContributionCents(sku.itemPriceCents+sku.estimatedShippingCents,
     sku.productionCostCents,sku.estimatedShippingCents)<800))
  return send({error:"A verified regular-cost retail price or print identity changed."},409);
 try{
  // No registration if any of the three exact quotes is no longer valid.
  await Promise.all(base.map(({sku})=>verifyPaperGoodsSupplierSku(sku)));
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:seller,error:sellerError}=await db.from("products")
   .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(sellerError||!seller?.seller_id)throw Error("Store seller record unavailable.");
  const titles=base.map(p=>p.sku.title);
  const {data:existing,error:existingError}=await db.from("products")
    .select("id,title,price,status,category").eq("seller_id",seller.seller_id)
    .in("title",titles);
  if(existingError||!existing)throw Error("Seller product records unavailable.");
  for(const {sku,product} of base){
   const matches=existing.filter(x=>x.title===sku.title);
   if(matches.length>1||(matches.length===1&&
     (!Number.isFinite(Number(matches[0].price))||
      !["active","draft"].includes(matches[0].status)||
      matches[0].category!==product!.category)))
    throw Error("Existing product identity, category, or status conflicts for "+sku.title+"; nothing overwritten.");
  }
  const pending=base.filter(({sku})=>!existing.some(x=>x.title===sku.title));
  if(pending.length){
   const payload=pending.map(({sku,product})=>({
    seller_id:seller.seller_id,title:sku.title,
    category:product!.category,price:sku.itemPriceCents/100,status:"active"
   }));
   const {data:created,error:createError}=await db.from("products")
    .insert(payload).select("id,title,status");
   if(createError||created?.length!==payload.length)
    throw Error("Store rejected active product registration.");
  }
  // The owner explicitly approved these three amounts. Repair older draft
  // or active NOVÉA prices only when the exact title/category/seller match.
  // Do not touch unrelated merchandise, checkout sessions or Printify.
  let updatedPrices=0,activatedDrafts=0;
  for(const {sku} of base){
   const row=existing.find(x=>x.title===sku.title);
   if(!row)continue;
   const mismatched=Math.round(Number(row.price)*100)!==sku.itemPriceCents;
   const draft=row.status==="draft";
   if(!mismatched&&!draft)continue;
   const {data:updated,error:updateError}=await db.from("products")
    .update({price:sku.itemPriceCents/100,status:"active"})
    .eq("id",row.id).eq("seller_id",seller.seller_id)
    .eq("title",sku.title).eq("category",base.find(x=>x.sku.title===sku.title)!.product!.category)
    .eq("status",row.status)
    .select("id,price,status").maybeSingle();
   if(updateError||updated?.status!=="active"||
     Math.round(Number(updated.price)*100)!==sku.itemPriceCents)
    throw Error("Unable to reconcile approved NOVÉA price for "+sku.title+".");
   if(mismatched)updatedPrices++;
   if(draft)activatedDrafts++;
  }
  const {data:final,error:finalError}=await db.from("products")
   .select("title,price,status,category").eq("seller_id",seller.seller_id)
   .in("title",titles);
  if(finalError||final?.length!==3||base.some(({sku,product})=>{
   const row=final.find(x=>x.title===sku.title);
   return !row||row.status!=="active"||
    Math.round(Number(row.price)*100)!==sku.itemPriceCents||
    row.category!==product!.category;
  }))throw Error("Final registered product prices require reconciliation.");
  return send({status:"ACTIVE_CHECKOUT_GATED_BY_LIVE_SUPPLIER_CHECK",
   retailPrices:{journal:2599,notebook:2399,poster:2299},
   registered:pending.length,activatedDrafts,updatedPrices,
   alreadyActive:3-pending.length-activatedDrafts,
   exactVariants:skus.map(x=>x.variantId),
   noPayments:true,noOrders:true,noManufacturing:true,noPrintifyPublication:true});
 }catch(e){
  console.warn("NOVÉA paper activation held",{reason:e instanceof Error?e.message.slice(0,180):"Supplier validation or product record unavailable."});
  return send({status:"HOLD",error:e instanceof Error?e.message.slice(0,200):
   "Exact paper-goods supplier and store verification failed.",
   noPayments:true,noOrders:true,noManufacturing:true},409);
 }
}
