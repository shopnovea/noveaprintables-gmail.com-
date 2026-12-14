import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";
import {BABY_KIDS_SALE_OPTIONS} from "../../../../lib/baby-kids-sale-options";
import {verifyBabyKidsSupplierSku} from "../../../../lib/baby-kids-supplier-verification";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const headers={"Cache-Control":"private, no-store"};
const json=(v:object,status=200)=>NextResponse.json(v,{headers,status});

/**
 * Owner-authorized ACTIVATE batch of TWO already reviewed Baby & Kids styles.
 * This registers an ACTIVE Supabase seller product; never publishes Printify
 * products, charges a card, creates a supplier order, or runs manufacturing.
 * Checkout still independently checks the exact variant/US location/cost,
 * the artwork PNG, fulfillment budget, and Stripe payment.
 */
export async function POST(request:Request){
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!email||!url||!anon||!service||!token)
   return json({error:"Owner sign-in required."},401);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==email)
   return json({error:"Verified NOVÉA owner only."},403);
 const body=await request.json().catch(()=>null);
 const offset=body?.offset;
 const lightCottonOnly=body?.confirmed==="activate_verified_youth_light_cotton_only";
 if((!lightCottonOnly&&body?.confirmed!=="activate_11_reviewed_baby_kids_us_supplier_skus")||
   body?.expectedStyles!==11||BABY_KIDS_SALE_OPTIONS.length!==11||
   !Number.isSafeInteger(offset)||offset<0||offset>=11||
   (lightCottonOnly?offset!==3:offset%2!==0))
   return json({error:"Explicit owner approval of the exact selected Baby & Kids styles required."},400);
 if(process.env.MERCH_CHECKOUT_ENABLED!=="true"||
   process.env.KEEPSAKE_ORDER_MODE!=="live"||
   process.env.keepsake_fulfillment_mode!=="manual")
   return json({error:"Live Stripe and owner-controlled manual fulfillment must remain configured."},409);
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:root,error:rootError}=await db.from("products").select("seller_id")
   .eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
 if(rootError||!root?.seller_id)return json({error:"Store owner record unavailable."},503);
 const results:Array<{title:string;variantId:number;status:string;reason?:string}>=[];
 const selectedOptions=lightCottonOnly?
   BABY_KIDS_SALE_OPTIONS.filter(v=>v.variantId===164633&&v.title==="Youth Light Cotton Tee"):
   BABY_KIDS_SALE_OPTIONS.slice(offset,offset+2);
 if(lightCottonOnly&&selectedOptions.length!==1)
   return json({error:"Approved Youth Light Cotton supplier option is missing."},409);
 for(const option of selectedOptions){
  try{
   const verified=await verifyBabyKidsSupplierSku(option.variantId);
   if(verified.title!==option.title||
      verified.itemPriceCents!==option.retailCents-option.shippingCents||
      verified.estimatedShippingCents!==option.shippingCents||
      verified.blueprintId!==option.blueprintId||
      verified.providerId!==option.providerId)
     throw new Error("Cost or supplier differs from the owner-approved plan.");
   const {data:existing,error:readError}=await db.from("products")
     .select("id,title,status,price").eq("seller_id",root.seller_id)
     .eq("title",option.title).limit(3);
   if(readError||!existing||existing.length>1)
     throw new Error("Seller product registration conflicts with existing records.");
   const basePrice=verified.itemPriceCents/100;
   if(existing.length===1){
    const record=existing[0];
    if(!["draft","active"].includes(record.status)||
       Math.round(Number(record.price)*100)!==verified.itemPriceCents)
      throw new Error("Existing seller product price or status requires review.");
    if(record.status==="active"){
      results.push({title:option.title,variantId:option.variantId,status:"already_active"});
      continue;
    }
    const {data:updated,error:updateError}=await db.from("products")
      .update({status:"active"}).eq("id",record.id)
      .eq("seller_id",root.seller_id).eq("status","draft")
      .select("id,status").maybeSingle();
    if(updateError||!updated||updated.status!=="active")
      throw new Error("Could not activate seller product.");
   }else{
    const {data:inserted,error:insertError}=await db.from("products")
      .insert({seller_id:root.seller_id,title:option.title,
        category:"Baby & Kids",price:basePrice,status:"active"})
      .select("id,status").maybeSingle();
    if(insertError||!inserted||inserted.status!=="active")
      throw new Error("Could not register active seller product.");
   }
   results.push({title:option.title,variantId:option.variantId,status:"activated"});
  }catch(error){
    results.push({title:option.title,variantId:option.variantId,status:"HOLD",
      reason:error instanceof Error?error.message.slice(0,175):
        "Supplier or seller record could not be verified."});
  }
 }
 return json({results,offset,totalStyles:11,
   noPrintifyOrders:true,noSupplierPublishing:true,
   noPaymentsCreated:true,manualFulfillmentOnly:true,
   note:"Active seller records allow only exact verified variants; no unapproved other sizes/colors."});
}
