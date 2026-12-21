import { NextResponse } from "next/server";
import { parseMerchType } from "../../../../lib/merch-product-type";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store"};
const reply = (body:object,status=200)=>NextResponse.json(body,{status,headers});

/** Read-only post-test payment confirmation. Never captures/refunds a payment. */
export async function GET(request:Request){
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const key=process.env.STRIPE_TEST_SECRET_KEY?.trim();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!owner||!url||!anon||!service||!key?.startsWith("sk_test_")||!token)
    return reply({error:"Test verification is not configured."},503);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
    return reply({error:"Owner login required."},403);
  const id=new URL(request.url).searchParams.get("session_id");
  if(!id||!/^cs_test_[a-zA-Z0-9]{8,255}$/.test(id))
    return reply({error:"Expected a Stripe test session ID."},400);
  try{
    const stripe=new Stripe(key);
    const session=await stripe.checkout.sessions.retrieve(id,{expand:["payment_intent"]});
    if(session.livemode!==false||session.client_reference_id!==user.id||
       !parseMerchType(session.metadata?.product??"")||
       session.metadata?.test_order!=="true"||session.metadata?.order_mode!=="test")
      return reply({error:"Stripe test session does not match this owner."},409);
    const payment=typeof session.payment_intent==="object"?session.payment_intent:null;
    const paymentPassed=session.status==="complete"&&session.payment_status==="paid"&&
      !!payment&&payment.livemode===false&&payment.status==="succeeded"&&
      payment.amount_received===session.amount_total&&session.amount_total!==null&&
      session.amount_total>0;
    const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:orders,error:lookupError}=await db.from("orders")
      .select("id,is_test,status,buyer_id,stripe_payment_intent_id,artwork_path")
      .eq("stripe_session_id",id).limit(2);
    if(lookupError)return reply({error:"Test order lookup unavailable."},503);
    const order=orders?.length===1?orders[0]:null;
    const recorded=!!order&&order.is_test===true&&order.buyer_id===user.id&&
      order.stripe_payment_intent_id===payment?.id&&
      order.artwork_path?.startsWith("test/")===true;
    let shippingRecorded=false;
    if(recorded){
      const {data:shipping,error:shippingError}=await db.from("order_shipping")
        .select("order_id").eq("order_id",order.id).maybeSingle();
      shippingRecorded=!shippingError&&shipping?.order_id===order.id;
    }
    return reply({
      testMode:true,paymentPassed,webhookRecorded:recorded,
      shippingRecorded,fullyVerified:paymentPassed&&recorded&&shippingRecorded,
      requiresReview:paymentPassed&&!recorded,
      livePaymentsEnabledByThisCheck:false,printifyOrdersCreated:0,
      note:recorded?"Test-only order saved and excluded from Printify production.":
        "If Stripe test payment succeeded but no test order was saved, check Stripe test webhook signing and deliveries."
    });
  }catch{
    return reply({error:"Could not verify test payment in Stripe."},503);
  }
}
