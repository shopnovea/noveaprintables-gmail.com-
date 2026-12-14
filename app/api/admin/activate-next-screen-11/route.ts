import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { NEXT_SCREEN_11_TITLES,nextScreen11Skus } from "../../../../lib/next-screen-11-sale";
import {NEXT_SCREEN_11_CANDIDATES} from "../../../../lib/next-screen-11-candidates";
import { verifyNextScreen11Sku } from "../../../../lib/next-screen-11-verification";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const headers={"Cache-Control":"private, no-store"};
const reply=(o:object,status=200)=>NextResponse.json(o,{status,headers});
/** Owner-only: register preapproved exact US-source styles as ACTIVE in
 * NOVÉA's own shop, not Printify. No Printify orders/publication or charges.
 * Batch two styles at a time, fail-closed on any supplier/source mismatch.
 */
export async function POST(request:Request){
 try{
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!email||!url||!anon||!service||!token)
    return reply({error:"Sign in to NOVÉA as the owner."},401);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==email)
    return reply({error:"Verified owner authorization required."},403);
  const body=await request.json().catch(()=>null);
  const offset=body?.offset;
  if(body?.confirmed!=="activate_next_verified_us_provider_styles"||
    body?.expectedStyles!==11||!Number.isSafeInteger(offset)||
    offset<0||offset>=NEXT_SCREEN_11_TITLES.length||offset%2!==0||
    NEXT_SCREEN_11_TITLES.length!==11)
    return reply({error:"Verified owner approval of the next 11 exact-cost items required."},400);
  if(process.env.MERCH_CHECKOUT_ENABLED!=="true"||
    process.env.KEEPSAKE_ORDER_MODE!=="live"||
    process.env.keepsake_fulfillment_mode!=="manual")
    return reply({error:"Production ordering must use live checkout and manual fulfillment."},409);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:owner,error:ownerError}=await db.from("products")
    .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(ownerError||!owner?.seller_id)
    return reply({error:"Store seller record could not be checked."},503);
  const names=NEXT_SCREEN_11_TITLES.slice(offset,offset+2);
  const results=[];
  const all=nextScreen11Skus();
  for(const title of names){
   const choices=all.filter(s=>s.title===title);
   if(!choices.length){
    results.push({title,status:"HOLD",reason:"Missing verified sale options."});
    continue;
   }
   const minimum=Math.min(...choices.map(c=>c.itemPriceCents));
   try{
    // Verify the exact unprinted template cost, print area, US rates and
    // provider location before activating any paid order path.
    await verifyNextScreen11Sku(choices[0]);
    const category=NEXT_SCREEN_11_CANDIDATES.find(c=>c.title===title)?.category;
    if(!category)throw new Error("Catalog category was not verified.");
    const {data:list,error:readError}=await db.from("products")
      .select("id,title,price,status").eq("seller_id",owner.seller_id)
      .eq("title",title).limit(3);
    if(readError||!list||list.length>1)throw new Error("Existing product records require reconciliation.");
    if(list.length===1){
      const row=list[0];
      if(Math.round(Number(row.price)*100)!==minimum||
         !["draft","active"].includes(row.status))
        throw new Error("Existing product price/status differs from the exact approved value.");
      if(row.status==="active"){
       results.push({title,status:"already_active",verifiedUSProviderAddress:true,
         firstVariant:choices[0].variantId,allVariants:choices.length});
       continue;
      }
      const {data:changed,error:changeError}=await db.from("products")
        .update({status:"active"}).eq("id",row.id)
        .eq("seller_id",owner.seller_id).eq("status","draft")
        .select("id").maybeSingle();
      if(changeError||!changed)throw new Error("Unable to activate existing store product.");
      results.push({title,status:"activated",verifiedUSProviderAddress:true,
        firstVariant:choices[0].variantId,allVariants:choices.length});
    }else{
      const first=choices[0];
      const {data:inserted,error:writeError}=await db.from("products")
        .insert({seller_id:owner.seller_id,title,
         category,
         price:minimum/100,status:"active"})
        .select("id,status").maybeSingle();
      if(writeError||!inserted||inserted.status!=="active")
        throw new Error("Store registration rejected. No product can accept payment.");
      results.push({title,status:"activated",verifiedUSProviderAddress:true,
        firstVariant:first.variantId,allVariants:choices.length});
    }
   }catch(e){
    results.push({title,status:"HOLD",reason:e instanceof Error?
      e.message.slice(0,175):"Supplier cost, U.S.-address provider or shop record could not be confirmed."});
   }
  }
  return reply({results,processed:results.length,offset,
    fullCatalog:NEXT_SCREEN_11_TITLES.length,
    noPrintifyOrders:true,noPaymentCreated:true,manualFulfillmentOnly:true,
    note:"Only styles passing Printify U.S.-address and real supplier cost checks register ACTIVE. Every variant is checked again on customer checkout."});
 }catch(error){
  return reply({error:error instanceof Error?error.message.slice(0,160):
    "Owner product activation is unavailable."},503);
 }
}