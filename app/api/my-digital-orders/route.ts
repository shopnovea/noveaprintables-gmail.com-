import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bundlePrices: Record<string,number> = {
  "2":149, "5":299, "10":499, "20":799,
};
const collectionNames:Record<string,string> = {
  ocean:"Ocean Friends",
  christmas:"Christmas",
  thanksgiving:"Thanksgiving",
  cozy:"Cozy Little Moments",
  flowers:"Flowers & Butterflies",
  farm:"Farm Friends",
  woodland:"Woodland Friends",
  mixed:"Mix & Match",
  activity_puzzles_and_mazes:"Puzzles & Mazes",
  activity_little_learners:"Little Learners",
  activity_word_fun:"Word Fun",
  activity_creative_activities:"Creative Activities",
  activity_seasonal_fun:"Seasonal Fun",
  activity_brain_games:"Brain Games",
  activity_cursive_writing:"Cursive Writing Practice",
};
function reply(data:object,status=200){
  return NextResponse.json(data,{
    status,headers:{"Cache-Control":"private, no-store","Vary":"Authorization"},
  });
}
function normalize(email:string|null|undefined){
  return (email||"").trim().toLowerCase();
}

/**
 * A confirmed Checkout Session is NOVÉA's permanent digital receipt.
 * Only return sessions bought with the authenticated, verified email address.
 * Never expose other buyers' Stripe records or Stripe API keys.
 *
 * Stripe's newer customer_details[email] filter is used when supported.
 * The bounded older-API fallback searches completed sessions server-side;
 * customers can still use their private confirmation link for older orders.
 */
export async function GET(request:Request){
  try{
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const secret=process.env.STRIPE_SECRET_KEY;
    if(!url||!anon||!secret)return reply({error:"Digital purchase history is temporarily unavailable."},503);

    const authHeader=request.headers.get("authorization")||"";
    if(!authHeader.startsWith("Bearer "))return reply({error:"Sign in to view your downloads."},401);
    const token=authHeader.slice(7).trim();
    if(!token)return reply({error:"Sign in to view your downloads."},401);

    const supabase=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:authError}=await supabase.auth.getUser(token);
    if(authError||!user?.email_confirmed_at||!user.email)return reply({error:"Please sign in with a verified email address."},401);
    const buyerEmail=normalize(user.email);
    if(!buyerEmail)return reply({error:"Email is not available."},401);

    const stripe=new Stripe(secret);
    type Item={session_id:string;created_at:string;title:string;page_count:number;amount_paid:number};
    const found=new Map<string,Item>();
    async function scan(filtered:boolean){
      let after:string|undefined;
      let more=false;
      // Filtered: up to 500 of this buyer's orders. Legacy API: last 1200 completed sessions.
      for(let page=0;page<(filtered?5:12);page++){
        const params=filtered
          ? {limit:100,status:"complete" as const,starting_after:after,customer_details:{email:user.email}}
          : {limit:100,status:"complete" as const,starting_after:after};
        const list=await stripe.checkout.sessions.list(params as Stripe.Checkout.SessionListParams);
        for(const session of list.data){
          const email=normalize(session.customer_details?.email||session.customer_email);
          if(email!==buyerEmail||session.mode!=="payment"||session.currency!=="usd"||session.status!=="complete")continue;
          if(session.payment_status!=="paid"&&session.payment_status!=="no_payment_required")continue;
          const productId=session.metadata?.product_id||"";
          const legacy=productId==="ocean-friends-bundle"&&session.amount_total===299&&session.payment_status==="paid";
          if(productId!=="coloring-pages-bundle"&&!legacy)continue;
          const count=Number(session.metadata?.bundle_size||"0");
          const price=bundlePrices[String(count)];
          const discount=session.total_details?.amount_discount??0;
          const total=session.amount_total,subtotal=session.amount_subtotal;
          const validAmounts=Number.isInteger(subtotal)&&Number.isInteger(total)&&Number.isInteger(discount)&&
            subtotal!==null&&total!==null&&discount>=0&&discount<=subtotal&&total===subtotal-discount&&
            (session.total_details?.amount_tax??0)===0&&(session.total_details?.amount_shipping??0)===0;
          if(!legacy&&(!price||!validAmounts||subtotal!==price))continue;
          const ids=(session.metadata?.selected_pictures||[
            session.metadata?.selected_pictures_1,
            session.metadata?.selected_pictures_2,
            session.metadata?.selected_pictures_3,
          ].filter(Boolean).join(",")).split(",").filter(Boolean);
          const expected=legacy?5:count;
          if(ids.length!==expected||new Set(ids).size!==expected)continue;
          const rawCollection=session.metadata?.collection||"mixed";
          found.set(session.id,{
            session_id:session.id,
            created_at:new Date(session.created*1000).toISOString(),
            title:collectionNames[rawCollection]||"Digital Printables",
            page_count:expected,
            amount_paid:total??0,
          });
        }
        more=list.has_more;
        if(!more||!list.data.length)break;
        after=list.data[list.data.length-1].id;
      }
      return more;
    }
    let incomplete=false;
    try{
      incomplete=await scan(true);
    }catch{
      // Older Stripe API versions may not support customer_details as a list filter.
      incomplete=await scan(false);
    }
    if(found.size===0&&!incomplete){
      // Preserve earlier anonymous Checkout purchases on older Stripe versions.
      incomplete=await scan(false);
    }
    const orders=[...found.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at));
    return reply({orders,incomplete});
  }catch(error){
    console.error("Digital purchase history lookup failed:",error instanceof Error?error.name:"Unknown error");
    return reply({error:"Digital downloads couldn't be loaded. Please try again."},503);
  }
}
