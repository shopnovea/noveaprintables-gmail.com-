import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getFulfillmentMode,getKeepsakeMode,KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";
import {verifyYouthCompetitorSupplier,YOUTH_COMPETITOR_FIXED} from "../../../../lib/youth-competitor-sale";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const h={"Cache-Control":"private, no-store"};
const reply=(x:object,status=200)=>NextResponse.json(x,{status,headers:h});

/** Owner-only, exact-cost-verified release of ONE Sport-Tek YST350 option.
 * The original Gildan Youth DryBlend tee remains held. No extra sizes,
 * colors, seller price modifications, Stripe payments, or Printify orders.
 */
export async function POST(request:Request){
 const data=await request.json().catch(()=>null);
 const c=YOUTH_COMPETITOR_FIXED;
 if(data?.confirmed!=="release_one_sport_tek_youth_competitor_front_only"||
    data?.variantId!==c.variantId||data?.priceCents!==c.retailCents)
  return reply({status:"HOLD",reason:"Explicit approval of the exact replacement and delivered retail is required."},400);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const ownerEmail=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!service||!ownerEmail||!token)
  return reply({status:"HOLD",reason:"Verified owner session required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==ownerEmail)
  return reply({status:"HOLD",reason:"Owner-only supplier release."},403);
 if(process.env.NOVEA_YOUTH_COMPETITOR_FOR_SALE!=="true"||
   process.env.MERCH_CHECKOUT_ENABLED!=="true"||
   getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
   !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"))
  return reply({status:"HOLD",reason:"Production release, manual fulfillment or live checkout configuration is not fully enabled."},409);
 try{
  // Cost source comes only from the one hidden print-area template.
  // This is read-only and checks the current U.S. supplier, variant ID,
  // saved front-only layout, manufacture and included U.S. shipping.
  await verifyYouthCompetitorSupplier();
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products")
   .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mouse?.seller_id)
   throw Error("NOVÉA seller account is unavailable.");
  const {data:rows,error:readError}=await db.from("products")
   .select("id,title,price,status,category")
   .eq("seller_id",mouse.seller_id).eq("title",c.title).limit(3);
  if(readError||!rows||rows.length!==1)
   throw Error("Exactly one existing owner-approved private draft required; no duplicates/new records.");
  const record=rows[0],base=c.retailCents-c.usShippingCents;
  if(record.category!=="Baby & Kids"||
    Math.round(Number(record.price)*100)!==base||
    !["draft","active"].includes(record.status))
   throw Error("Draft price, category or status differs; no overwrites.");
  if(record.status==="active")
   return reply({status:"ALREADY_ACTIVE_SUPPLIER_VERIFIED",title:c.title,
     option:c.option,retailCents:c.retailCents,variantId:c.variantId,
     currentSupplierVerified:true,
     noPayments:true,noPrintifyOrders:true,noManufacturing:true});
  const {data:updated,error:writeError}=await db.from("products")
   .update({status:"active"}).eq("seller_id",mouse.seller_id)
   .eq("id",record.id).eq("status","draft")
   .eq("category","Baby & Kids")
   .eq("price",base/100).select("id,status").maybeSingle();
  if(writeError||updated?.status!=="active")
   throw Error("Unable to verify active seller registration.");
  return reply({status:"ACTIVATED_EXACT_FRONT_ONLY_REPLACEMENT",title:c.title,
   option:c.option,retailCents:c.retailCents,variantId:c.variantId,
   manufacturingCents:c.manufacturingCents,usShippingCents:c.usShippingCents,
   currentSupplierVerified:true,
   noPayments:true,noPrintifyOrders:true,noManufacturing:true,
   note:"This is the Sport-Tek replacement, not the held Gildan tee. Every live checkout must independently recheck cost, printing, provider and U.S. shipping."});
 }catch(e){
  return reply({status:"HOLD_EXACT_FRONT_ONLY_REPLACEMENT",
   title:c.title,option:c.option,variantId:c.variantId,
   reason:e instanceof Error?e.message.slice(0,190):
    "Current supplier, fixed cost or saved print layout could not be reverified.",
   noPayments:true,noPrintifyOrders:true,noManufacturing:true},409);
 }
}
