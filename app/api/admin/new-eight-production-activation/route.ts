import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {NEW_EIGHT_CANDIDATES} from "../../../../lib/new-eight-candidates";
import {nextScreen11Sku} from "../../../../lib/next-screen-11-sale";
import {verifyNextScreen11Sku} from "../../../../lib/next-screen-11-verification";
import {KEEPSAKE_PRODUCTS,getFulfillmentMode,getKeepsakeMode} from "../../../../lib/keepsake-config";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const respond=(o:object,status=200)=>NextResponse.json(o,{status,headers});

/** One-time owner-directed production activation, sealed by a temporary
 * Vercel production secret that is NOT in GitHub. Only eight fixed SKU IDs
 * are eligible, one at a time. Does not take payments, print, ship, publish
 * Printify catalog products or create supplier orders.
 */
export async function GET(request:Request){
 const u=new URL(request.url);
 const secret=process.env.NOVEA_EIGHT_AUTOPREP_SECRET;
 const presented=u.searchParams.get("key");
 const input=u.searchParams.get("index")??"";
 if(!secret||secret.length<90||!presented||presented!==secret||
   !/^[0-7]$/.test(input))
  return respond({error:"Not found."},404);
 const index=Number(input),candidate=NEW_EIGHT_CANDIDATES[index];
 if(!candidate)return respond({status:"HOLD_UNLISTED_SKU"},409);
 const fallback={index,title:candidate.title,variantId:candidate.variantId,
  ordersCreated:false,chargesCreated:false,publishing:false,
  fulfillmentMode:"manual",customerCheckoutAvailable:false};
 try{
  if(process.env.MERCH_CHECKOUT_ENABLED!=="true"||
    getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual")
   return respond({...fallback,status:"HOLD_CHECKOUT_OR_FULFILLMENT_GUARD"},409);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return respond({...fallback,status:"HOLD_DB_CONFIGURATION"},503);
  const sku=nextScreen11Sku(candidate.variantId);
  if(!sku||sku.title!==candidate.title||sku.blueprintId!==candidate.blueprintId||
    sku.providerId!==candidate.providerId||sku.printWidth!==candidate.printWidth||
    sku.printHeight!==candidate.printHeight||
    sku.itemPriceCents+sku.estimatedShippingCents!==candidate.retailCents||
    sku.itemPriceCents<=0||
    sku.printPositions?.length!==candidate.printPositions.length)
   return respond({...fallback,status:"HOLD_NOT_PRICE_AND_LAYOUT_ALLOWLISTED"},409);
  // Verifies live US-address supplier, exact catalog print positions, exact
  // hidden full-print manufacturer cost and included basic USA shipping.
  await verifyNextScreen11Sku(sku);
  const db=createClient(url,service,{auth:{
   persistSession:false,autoRefreshToken:false
  }});
  const {data:owner,error:ownerError}=await db.from("products")
   .select("seller_id")
   .eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(ownerError||!owner?.seller_id)
   return respond({...fallback,status:"HOLD_SELLER_CONFIGURATION"},503);
  const {data:found,error:findError}=await db.from("products")
   .select("id,title,price,status").eq("seller_id",owner.seller_id)
   .eq("title",candidate.title).limit(3);
  if(findError||!found||found.length>1)
   return respond({...fallback,status:"HOLD_CONFLICTING_STORE_LISTINGS"},409);
  const expected=sku.itemPriceCents;
  const result={
   index,title:candidate.title,variantId:candidate.variantId,
   shippingIncludedPriceCents:candidate.retailCents,
   basePriceCents:expected,registeredPriceCents:expected,
   usAddressProviderVerified:true,exactShopCostVerified:true,
   printAreasVerified:true,manualFulfillmentOnly:true,
   ordersCreated:false,chargesCreated:false,
   supplierProductPublished:false,
   customerCheckoutAvailable:true
  };
  if(found.length===1){
   const record=found[0];
   if(Math.round(Number(record.price)*100)!==expected||
     !["active","draft"].includes(record.status))
    return respond({...fallback,status:"HOLD_EXISTING_PRICE_OR_STATUS_CONFLICT"},409);
   if(record.status==="active")
    return respond({...result,status:"ALREADY_ACTIVE"});
   const {data:changed,error:changeError}=await db.from("products")
    .update({status:"active"}).eq("id",record.id)
    .eq("seller_id",owner.seller_id).eq("status","draft")
    .select("id,status").maybeSingle();
   if(changeError||changed?.status!=="active")
    return respond({...fallback,status:"HOLD_ACTIVATION_FAILED"},409);
   return respond({...result,status:"ACTIVATED"});
  }
  const {data:added,error:insertError}=await db.from("products")
   .insert({seller_id:owner.seller_id,title:candidate.title,
    category:candidate.category,price:expected/100,status:"active"})
   .select("id,status").maybeSingle();
  if(insertError||added?.status!=="active")
   return respond({...fallback,status:"HOLD_INSERT_REJECTED",
    code:insertError?.code??null},409);
  return respond({...result,status:"ACTIVATED"});
 }catch(error){
  // Do not activate a product if supplier costs/layout or any other
  // live checkout prerequisite cannot be confirmed.
  return respond({...fallback,status:"HOLD_VERIFICATION_FAILED",
   reason:error instanceof Error?error.message.slice(0,180):
     "Live supplier or order verification unavailable."},409);
 }
}
