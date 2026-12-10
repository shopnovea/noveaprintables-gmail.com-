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
const reply=(v:object,status=200)=>NextResponse.json(v,{status,headers});
const APRON_STYLE_COUNTS:Record<string,number>={
 "Kitchen Apron":1,
 "Full-Length Apron":7,
 "Waist Apron with Pockets":5
};

/** Owner-signature-gated retail registration of three independently quoted
 * apron styles. Does NOT enable public checkout; release still requires
 * NOVEA_PRIVATE_QUOTES_FOR_SALE=true as a separate deployment decision.
 * It cannot create a Printify order or a Stripe payment.
 */
export async function POST(request:Request){
 const title=(await request.clone().json().catch(()=>null))?.title;
 const input=await request.json().catch(()=>null);
 if(input?.confirmed!=="register_quoted_apron_after_exact_supplier_validation"||
   typeof title!=="string"||!Object.hasOwn(APRON_STYLE_COUNTS,title))
  return reply({error:"Explicit owner-approved apron style required."},400);
 const ownerEmail=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!ownerEmail||!url||!anon||!service||!token)
  return reply({error:"Signed-in NOVÉA owner required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==ownerEmail)
  return reply({error:"Confirmed NOVÉA owner authentication required."},403);
 if(getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
    process.env.MERCH_CHECKOUT_ENABLED!=="true"||
    !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"))
  return reply({error:"The established customer checkout configuration is incomplete."},409);
 // Owner-approved registration is safe even once a retail-release gate is
 // enabled: each apron color must still pass current exact supplier audits,
 // and public checkout independently verifies the active seller record.
 // Never block safe registration just because other styles are already live.

 const rows=NEW_EIGHT_CANDIDATES.filter(x=>x.title===title);
 if(rows.length!==APRON_STYLE_COUNTS[title]||
   new Set(rows.map(x=>x.variantId)).size!==rows.length||
   new Set(rows.map(x=>x.blueprintId+"-"+x.providerId)).size!==1)
  return reply({title,status:"HOLD",reason:"Fixed apron supplier or variant count changed."},409);
 const skus=rows.map(row=>privateQuoteNewEightSku(row.variantId));
 if(skus.some((sku,i)=>!sku||sku.title!==title||
   sku.blueprintId!==rows[i].blueprintId||
   sku.providerId!==rows[i].providerId))
  return reply({title,status:"HOLD",reason:"The quotes are incomplete or inconsistent."},409);
 const confirmed=skus.filter((sku):sku is NonNullable<typeof sku>=>sku!==null);
 const base=confirmed[0].itemPriceCents;
 if(confirmed.some(x=>x.itemPriceCents!==base)||
   rows.some(x=>x.category!=="Accessories"))
  return reply({title,status:"HOLD",reason:"The proposed retail and seller category differ."},409);
 try{
  // Independently verify EVERY apron color against its own unpublished
  // DO NOT PRINT cost record, live US rate, provider, exact print layout
  // and minimum contribution. Two simultaneous requests at most.
  for(let index=0;index<confirmed.length;index+=2){
   const group=await Promise.all(confirmed.slice(index,index+2).map(sku=>
     verifyNextScreen11Sku(sku,true)));
   if(group.some(x=>!x.verified))throw Error("An apron color failed its exact supplier check.");
  }
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products").select("seller_id")
   .eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mouse?.seller_id)throw Error("Store owner could not be verified.");
  const {data:registered,error:readError}=await db.from("products")
   .select("id,title,price,category,status").eq("seller_id",mouse.seller_id)
   .eq("title",title).limit(2);
  if(readError||!registered||registered.length>1)throw Error("Seller listings are duplicated or unavailable.");
  if(registered.length===1){
   const row=registered[0];
   if(Math.round(Number(row.price)*100)!==base||
     row.category!=="Accessories"||!["draft","active"].includes(row.status))
     throw Error("Existing listing category, status or price has changed.");
   if(row.status==="draft"){
    const {data:updated,error:updateError}=await db.from("products")
      .update({status:"active"}).eq("id",row.id)
      .eq("seller_id",mouse.seller_id).eq("status","draft")
      .select("id,status").maybeSingle();
    if(updateError||updated?.status!=="active")throw Error("Activation of existing draft could not be verified.");
    return reply({title,status:"REGISTERED_ACTIVE_SALE_GATED",
      newRows:0,variants:rows.length,checkoutRequiresCurrentSupplierVerification:true,
      noPayments:true,noSupplierOrders:true,noManufacturing:true});
   }
   return reply({title,status:"ALREADY_REGISTERED_SALE_GATED",
      newRows:0,variants:rows.length,checkoutRequiresCurrentSupplierVerification:true,
      noPayments:true,noSupplierOrders:true,noManufacturing:true});
  }
  const {data:inserted,error:insertError}=await db.from("products")
    .insert({seller_id:mouse.seller_id,title,category:"Accessories",
      price:base/100,status:"active"}).select("id,status").maybeSingle();
  if(insertError||!inserted||inserted.status!=="active")
   throw Error("Seller registration failed; no product was authorized for checkout.");
  return reply({title,status:"REGISTERED_ACTIVE_SALE_GATED",
   newRows:1,variants:rows.length,checkoutRequiresCurrentSupplierVerification:true,
   noPayments:true,noSupplierOrders:true,noManufacturing:true});
 }catch(error){
  return reply({title,status:"HOLD",reason:error instanceof Error?
   error.message.slice(0,180):"Supplier or store verification failed.",
   checkoutRequiresCurrentSupplierVerification:true,noPayments:true,noSupplierOrders:true,
   noManufacturing:true},409);
 }
}
