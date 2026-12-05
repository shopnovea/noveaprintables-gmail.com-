import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog } from "../../../lib/keepsake-approved-merch";
import { getFulfillmentMode,getKeepsakeMode } from "../../../lib/keepsake-config";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store"};
export async function GET(request:Request){
 const raw=new URL(request.url).searchParams.get("variantId");
 if(!raw||!/^[1-9][0-9]{1,8}$/.test(raw))
  return NextResponse.json({available:false},{headers});
 const selected=getApprovedMerchCatalog().filter(s=>s.variantId===Number(raw));
 if(selected.length!==1)return NextResponse.json({available:false},{headers});
 if(process.env.MERCH_LIVE_CHECKOUT_ENABLED!=="true"||
    getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
    !process.env.STRIPE_SECRET_KEY?.startsWith("sk_live_")||
    !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"))
  return NextResponse.json({available:false},{headers});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!service)return NextResponse.json({available:false},{headers});
 try{
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.from("products").select("title,status,price")
   .eq("title",selected[0].title).limit(2);
  const same=getApprovedMerchCatalog().filter(s=>s.title===selected[0].title);
  const minimum=Math.min(...same.map(s=>s.itemPriceCents));
  if(error||data?.length!==1||data[0].status!=="active"||
     Math.round(Number(data[0].price)*100)!==minimum)
   return NextResponse.json({available:false},{headers});
  return NextResponse.json({available:true,variantId:Number(raw),itemPriceCents:selected[0].itemPriceCents},{headers});
 }catch{return NextResponse.json({available:false},{headers});}
}
