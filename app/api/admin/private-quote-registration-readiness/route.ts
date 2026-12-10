import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {KEEPSAKE_PRODUCTS,getKeepsakeMode,getFulfillmentMode} from "../../../../lib/keepsake-config";
import {NEW_EIGHT_CANDIDATES} from "../../../../lib/new-eight-candidates";
import {privateQuoteNewEightSku} from "../../../../lib/next-screen-11-sale";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=30;
const h={"Cache-Control":"private, no-store"};
const reply=(v:object,status=200)=>NextResponse.json(v,{status,headers:h});

/** Read-only seller registration preparation for exactly 20 quoted SKUs.
 * Does not approve, register, activate, charge or send supplier orders.
 */
export async function GET(request:Request){
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!owner||!url||!anon||!service||!token)
  return reply({error:"NOVÉA owner access required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
  return reply({error:"Verified owner sign-in required."},403);
 const quotes=NEW_EIGHT_CANDIDATES.filter(v=>v.title!=="Apron (AOP)");
 const titleSet=new Set(quotes.map(v=>v.title));
 const skuSet=new Set(quotes.map(v=>v.variantId));
 if(quotes.length!==20||skuSet.size!==20||titleSet.size!==10)
  return reply({error:"Quote style or variant count changed; nothing was modified."},409);
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:mouse,error:mouseError}=await db.from("products")
  .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).maybeSingle();
 if(mouseError||!mouse?.seller_id)
  return reply({error:"Seller owner registration could not be checked."},503);
 const {data:registered,error:registrationError}=await db.from("products")
  .select("id,title,category,price,status").eq("seller_id",mouse.seller_id)
  .in("title",[...titleSet]);
 if(registrationError||!registered)
  return reply({error:"Current registration could not be checked."},503);
 const rows=[...titleSet].map(title=>{
  const list=quotes.filter(v=>v.title===title);
  const approved=list.map(v=>privateQuoteNewEightSku(v.variantId));
  const exact=approved.every((s,i)=>s!==null&&s.title===title&&
   s.variantId===list[i].variantId&&s.blueprintId===list[i].blueprintId&&
   s.providerId===list[i].providerId);
  const basePrices=approved.filter(s=>s!==null).map(s=>s!.itemPriceCents);
  const onePrice=basePrices.length===list.length&&new Set(basePrices).size===1;
  const expectedBase=onePrice?basePrices[0]:null;
  const rows=registered.filter(r=>r.title===title);
  let status="HOLD_INCOMPLETE_QUOTE_OR_PRICE";
  if(exact&&onePrice){
   if(rows.length===0)status="READY_TO_REGISTER_AFTER_OWNER_APPROVAL";
   else if(rows.length>1)status="HOLD_DUPLICATE_SELLER_LISTINGS";
   else if(Math.round(Number(rows[0].price)*100)!==expectedBase||
     rows[0].category!==list[0].category)
    status="HOLD_PRICE_OR_CATEGORY_CONFLICT";
   else if(rows[0].status==="active")
    status="MATCHING_ACTIVE_RECORD_FOUND_RELEASE_STILL_BLOCKED";
   else if(rows[0].status==="draft")
    status="READY_TO_ACTIVATE_AFTER_OWNER_APPROVAL";
   else status="HOLD_UNEXPECTED_SELLER_STATUS";
  }
  return {title,variants:list.length,variantIds:list.map(v=>v.variantId),
   expectedStoredItemPriceCents:expectedBase,
   priceCustomerPaysCents:onePrice?list[0].retailCents:null,
   status};
 });
 return reply({ownerOnly:true,readOnly:true,totalStyles:rows.length,totalVariants:quotes.length,
  rows,checkoutReleaseEnabled:process.env.NOVEA_PRIVATE_QUOTES_FOR_SALE==="true",
  checkoutConfigurationPresent:process.env.MERCH_CHECKOUT_ENABLED==="true"&&
   getKeepsakeMode()==="live"&&getFulfillmentMode()==="manual"&&
   !!process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"),
  ordersCreated:0,paymentsCreated:0,shopRecordsCreated:0,productionStarted:false,
  note:"No new retail approval or checkout activation. Registration status and proposed stored prices are available for reconciliation."});
}
