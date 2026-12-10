import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {KEEPSAKE_PRODUCTS,getKeepsakeMode,getFulfillmentMode} from "../../../../lib/keepsake-config";
import {privateQuoteNewEightSku,nextScreen11Sku} from "../../../../lib/next-screen-11-sale";
import {verifyNextScreen11Sku} from "../../../../lib/next-screen-11-verification";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const h={"Cache-Control":"private, no-store"};
const send=(x:object,status=200)=>NextResponse.json(x,{status,headers:h});
// Exactly the 20 owner-quoted variants: seven other styles and thirteen apron colors.
// The original Apron (AOP) is retained separately and is not in this batch.
const QUOTE_SKUS=[45132,105372,44526,62070,71924,72763,111492,
 397068,250676,316169,
 250677,250678,250679,250680,250681,250682,
 316171,316173,316174,316175] as const;

export async function GET(request:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!owner||!token)
  return send({error:"Signed-in NOVÉA owner is required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
  return send({error:"Only the confirmed owner may review private supplier costs."},403);
 const i=new URL(request.url).searchParams.get("index");
 if(!i||!/^(?:[0-9]|1[0-9])$/.test(i))return send({error:"Valid quote index 0–19 required."},400);
 const index=Number(i),variantId=QUOTE_SKUS[index];
 const sku=privateQuoteNewEightSku(variantId);
 if(!sku||sku.variantId!==variantId)
  return send({index,variantId,status:"HOLD_UNAPPROVED_OR_INCOMPLETE_QUOTE",checkoutActivated:false},409);
 const price=sku.itemPriceCents+sku.estimatedShippingCents;
 const fee=Math.ceil(price*.029)+30;
 const seasonalAllowance=Date.now()>=Date.UTC(2026,9,15)&&Date.now()<Date.UTC(2027,0,18)?40:0;
 const baselineContribution=price-sku.productionCostCents-sku.estimatedShippingCents-fee-seasonalAllowance;
 const checkoutConfigPresent=process.env.MERCH_CHECKOUT_ENABLED==="true"&&
  getKeepsakeMode()==="live"&&getFulfillmentMode()==="manual"&&
  !!process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_")&&
  !!process.env.PRINTIFY_API_TOKEN?.trim()&&
  /^[0-9]+$/.test(process.env.printify_shop_id?.trim()??"")&&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY;
 let registrationSafe=false,registeredStatus="STORE_CHECK_UNAVAILABLE";
 if(service){
  try{
   const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
   const {data:mouse,error:mouseError}=await db.from("products")
    .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).maybeSingle();
   if(mouseError||!mouse?.seller_id)throw Error("Seller missing");
   const {data:rows,error:rowsError}=await db.from("products")
    .select("id,title,price,status").eq("seller_id",mouse.seller_id)
    .eq("title",sku.title).limit(3);
   if(rowsError||!rows)throw Error("Registration lookup unavailable");
   const itemBase=sku.itemPriceCents;
   registrationSafe=rows.length===0||(rows.length===1&&
     ["draft","active"].includes(rows[0].status)&&
     Math.round(Number(rows[0].price)*100)===itemBase);
   registeredStatus=rows.length===0?"NOT_REGISTERED":
     rows.length>1?"HOLD_DUPLICATE_PRODUCTS":
     !registrationSafe?"HOLD_PRICE_OR_STATUS_CONFLICT":
     rows[0].status==="active"?"ACTIVE_ROW_PRESENT":"DRAFT_ROW_PRESENT";
  }catch{registeredStatus="STORE_CHECK_UNAVAILABLE";}
 }
 try{
  if(baselineContribution<500)throw Error("Less than $5 conservative price contribution.");
  // Recheck provider US return-country, EXACT print positions including
  // multi-side socks, enabled private shop cost, highest current US base
  // shipping, and cost ceilings. These are GET calls to Printify only.
  const result=await verifyNextScreen11Sku(sku,true);
  const actualContribution=price-result.productionCostCents-
   result.usShippingCents-fee-seasonalAllowance;
  if(actualContribution<500)throw Error("Current supplier cost leaves less than $5.");
  return send({index,title:sku.title,variantId,status:"SUPPLIER_PASS_QUOTE_ONLY",
   providerId:sku.providerId,blueprintId:sku.blueprintId,
   option:sku.option,printPositions:sku.printPositions,
   exactManufacturingCostCents:result.productionCostCents,
   shippingMethod:sku.shippingMethod,usShippingCents:result.usShippingCents,
   proposedRetailCents:price,conservativeContributionCents:actualContribution,
   seasonalAllowanceCents:seasonalAllowance,usProviderAddressVerified:true,
   registrationSafe,registeredStatus,checkoutConfigPresent,
   checkoutVariantAllowlisted:nextScreen11Sku(variantId)!==null,
   checkoutActivated:false,paymentsCreated:false,ordersCreated:false,
   printifyTemplatesCreated:false,
   note:"Read-only supplier preflight passed; pricing remains proposed. No live payment or fulfillment test was made."});
 }catch(e){
  return send({index,title:sku.title,variantId,status:"HOLD_SUPPLIER_OR_CHECKOUT_PREFLIGHT",
   reason:e instanceof Error?e.message.slice(0,200):"Supplier verification unavailable",
   proposedRetailCents:price,registrationSafe,registeredStatus,
   checkoutConfigPresent,checkoutVariantAllowlisted:false,
   checkoutActivated:false,paymentsCreated:false,ordersCreated:false,
   printifyTemplatesCreated:false},200);
 }
}
