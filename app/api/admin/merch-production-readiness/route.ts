import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog } from "../../../../lib/keepsake-approved-merch";
import { KEEPSAKE_PROPOSED_RETAIL } from "../../../../lib/keepsake-proposed-retail";
import { DRAFT_PRODUCTS } from "../../../../lib/keepsake-draft-products";
import { additionalApprovedVariants, additionalApprovedStyles, additionalMinimumPrice } from "../../../../lib/additional-approved-merch";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
type Result={name:string;ready:boolean;details:string};
export async function GET(request:Request){
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!owner||!url||!anon||!token)return NextResponse.json({error:"Owner access is not configured."},{status:401,headers});
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
  return NextResponse.json({error:"Owner access required."},{status:403,headers});
 const checks:Result[]=[];
 const check=(name:string,ready:boolean,details:string)=>checks.push({name,ready,details});
 const mode=process.env.KEEPSAKE_ORDER_MODE?.trim()??"disabled";
 const fulfillment=process.env.keepsake_fulfillment_mode?.trim()??"disabled";
 const sk=process.env.STRIPE_SECRET_KEY?.trim();
 const webhook=process.env.KEEPSAKE_WEBHOOK_SECRET?.trim();
 const approved=getApprovedMerchCatalog();
 const styles=new Set(approved.map(v=>v.title));
 const additional=additionalApprovedVariants();
 const additionalStyles=additionalApprovedStyles();
 const additionalTitles=new Set(additionalStyles.map(x=>x.title));
 check("Item pricing",approved.length===50&&styles.size===20,
  approved.length+" exact variants / "+styles.size+" styles with price, supplier, print dimensions and >= $5 modeled contribution");
 check("Additional owner-approved retail schedules",additional.length===430&&additionalStyles.length===11,
  additional.length+" exact variants across "+additionalStyles.length+" styles; current supplier cost, shipping and margin are checked at checkout");
 check("Live Stripe credentials",!!sk&&(sk.startsWith("sk_live_")||sk.startsWith("rk_live_")),
  sk&&(sk.startsWith("sk_live_")||sk.startsWith("rk_live_"))?"Live key present":"Live Stripe secret not configured");
 check("Stripe webhook signing",!!webhook&&webhook.startsWith("whsec_"),
  webhook?.startsWith("whsec_")?"Webhook secret present":"Live webhook signing secret missing");
 check("Owner and customer order email delivery",
  !!process.env.RESEND_API_KEY?.trim() &&
  !!process.env.KEEPSAKE_OWNER_EMAIL?.trim() &&
  /^[a-f0-9]{64,}$/i.test(process.env.NOVEA_UNSUBSCRIBE_SECRET?.trim()??""),
  process.env.RESEND_API_KEY?.trim() ?
    "Email API credential present; sender-domain verification and actual delivery still require provider confirmation" :
    "Email templates and unsubscribe are installed, but Resend is not connected; no order emails are sent");
 check("Printify API configuration",!!process.env.PRINTIFY_API_TOKEN&&/^\d+$/.test(process.env.printify_shop_id??""),
  !!process.env.PRINTIFY_API_TOKEN&&/^\d+$/.test(process.env.printify_shop_id??"")?"API token and shop identifier present":"Printify API configuration missing");
 check("Artwork storage",!!process.env.SUPABASE_SERVICE_ROLE_KEY,
  process.env.SUPABASE_SERVICE_ROLE_KEY?"Server-side artwork storage credential present":"Storage service credential missing");
 // These describe shipped capabilities, not a claim that live payments have passed QA.
 check("Merchandise checkout adapter",true,
  "Dedicated /api/merchandise-checkout with server-side SKU, artwork, pricing and release gates");
 check("Merchandise webhook/order recorder",true,
  "Signature-verified keepsake webhook dispatches to merchandise recorder with paid-session verification and idempotency");
 check("Merchandise Printify fulfillment",true,
  "Manual fulfillment routines accept approved merchandise variants with cost and production approval checks");
 check("Merchandise customer editor purchase action",true,
  "Universal product editor routes approved variants to the gated merchandise checkout");
 check("Merchandise release switch",process.env.MERCH_CHECKOUT_ENABLED==="true",
  process.env.MERCH_CHECKOUT_ENABLED==="true"?"Release switch enabled":"MERCH_CHECKOUT_ENABLED is not true");
 check("Verified live purchase and fulfillment",false,
  "Live end-to-end payment, signed webhook, order storage, supplier submission and production test not yet evidenced");
 check("Live order setting",mode==="live",
  mode==="live"?"Live order mode configured":"Order mode is "+mode);
 check("Fulfillment setting",fulfillment==="manual"||fulfillment==="automatic",
  fulfillment==="automatic"?"Automatic sending configured (never at a loss)":fulfillment==="manual"?"Manual owner approval configured":"Fulfillment mode is "+fulfillment);
 const dbChecks:{title:string;status:string|null;listedPriceCents:number|null;matchesBasePrice:boolean}[]=[];
 const extraDbChecks:{title:string;status:string|null;listedPriceCents:number|null;matchesBasePrice:boolean}[]=[];
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(service){
  try{
   const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
   const {data:mouse,error:mouseError}=await db.from("products").select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
   if(mouseError||!mouse?.seller_id)throw new Error("Store seller could not be verified");
   const {data:products,error:productsError}=await db.from("products").select("title,status,price").eq("seller_id",mouse.seller_id)
     .in("title",[...styles,...additionalTitles]);
   if(productsError)throw productsError;
   for(const title of [...styles].sort()){
    const record=(products??[]).find(p=>p.title===title);
    const configured=DRAFT_PRODUCTS.find(p=>p.title===title);
    const cents=record?.price===undefined||record.price===null?null:Math.round(Number(record.price)*100);
    dbChecks.push({title,status:record?.status??null,listedPriceCents:cents,
      matchesBasePrice:cents!==null&&cents===configured?.priceCents});
   }
   check("20 styles registered in store",dbChecks.length===20&&dbChecks.every(p=>p.status!==null&&p.matchesBasePrice),
    dbChecks.filter(p=>p.status!==null&&p.matchesBasePrice).length+"/20 supplier-priced styles registered at their minimum style prices");
   check("Store record publication",dbChecks.length===20&&dbChecks.every(p=>p.status==="active"),
    dbChecks.filter(p=>p.status==="active").length+"/20 live product records; not sufficient to authorize checkout");
   for(const title of [...additionalTitles].sort()){
     const rows=(products??[]).filter(p=>p.title===title);
     const record=rows.length===1?rows[0]:null;
     const cents=record?.price===undefined||record.price===null?null:Math.round(Number(record.price)*100);
     extraDbChecks.push({title,status:record?.status??null,listedPriceCents:cents,
       matchesBasePrice:cents!==null&&cents===additionalMinimumPrice(title)&&rows.length===1});
   }
   check("11 additional styles published in store",
     extraDbChecks.length===11&&extraDbChecks.every(p=>p.status==="active"&&p.matchesBasePrice),
     extraDbChecks.filter(p=>p.status==="active"&&p.matchesBasePrice).length+
       "/11 published at exact owner-approved minimum style prices");
  }catch{
   check("Product database verification",false,"Unable to verify product status and retail prices without database connectivity");
  }
 }else{
  check("Product database verification",false,"Database service credential missing");
 }
 const held=KEEPSAKE_PROPOSED_RETAIL.filter(x=>x.status==="hold-for-cost-review").map(x=>x.title);
 const unpriced=DRAFT_PRODUCTS.filter(x=>x.priceCents===0).map(x=>x.title);
 const unverified=DRAFT_PRODUCTS.filter(x=>!styles.has(x.title)&&!additionalTitles.has(x.title)).map(x=>x.title);
 check("Remaining product validation",unverified.length===0,
  unverified.length===0?"All catalog styles have approved supplier data":
  unverified.length+" of "+DRAFT_PRODUCTS.length+" catalog styles still require verified supplier costs and prices");
 // A first actual customer shipment cannot be "verified" before it exists.
 // Distinguish that historical milestone from whether current eligible products
 // can safely initiate a manual-fulfillment checkout.
 const activeTitles = new Set(dbChecks.filter(x=>x.status==="active"&&x.matchesBasePrice).map(x=>x.title));
 const activeAdditionalTitles=new Set(extraDbChecks.filter(x=>x.status==="active"&&x.matchesBasePrice).map(x=>x.title));
 const eligibleVariants = approved.filter(x=>activeTitles.has(x.title)).length+
   additional.filter(x=>activeAdditionalTitles.has(x.title)).length;
 const liveCheckoutConfigured =
   process.env.MERCH_CHECKOUT_ENABLED==="true" &&
   mode==="live" && (fulfillment==="manual"||fulfillment==="automatic") &&
   !!sk && (sk.startsWith("sk_live_") || sk.startsWith("rk_live_")) &&
   !!webhook?.startsWith("whsec_") &&
   !!process.env.KEEPSAKE_OWNER_EMAIL?.trim() &&
   !!process.env.PRINTIFY_API_TOKEN?.trim() &&
   /^[0-9]+$/.test(process.env.printify_shop_id?.trim()??"") &&
   !!process.env.SUPABASE_SERVICE_ROLE_KEY;
 const canAcceptLiveOrders = liveCheckoutConfigured && eligibleVariants>0;
 // Read-only Resend domain status: some sending-only keys forbid domain listing.
 // A 403 must be reported as "not inspectable", not as "unverified".
 let emailSenderStatus = "Not checked — RESEND_API_KEY missing";
 if (process.env.RESEND_API_KEY?.trim()) {
   try {
     const response = await fetch("https://api.resend.com/domains",{
       method:"GET",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY.trim()},
       cache:"no-store",signal:AbortSignal.timeout(6000)
     });
     if(response.ok) {
       const result:unknown=await response.json();
       const list=(result&&typeof result==="object"&&"data" in result&&
         Array.isArray(result.data))?result.data:[];
       const domain=list.find((v:unknown)=>v!==null&&typeof v==="object"&&
         "name" in v && v.name==="mail.noveaodelis.com") as
         {name:string;status?:string}|undefined;
       emailSenderStatus=domain
         ?"mail.noveaodelis.com: "+String(domain.status??"status unavailable")
         :"mail.noveaodelis.com not listed by this Resend account";
     } else {
       emailSenderStatus=response.status===401||response.status===403
         ?"Domain status cannot be inspected with this API key; check Resend Domains"
         :"Resend domain status unavailable (HTTP "+response.status+")";
     }
   } catch {
     emailSenderStatus="Resend domain status unavailable; check Resend Domains";
   }
 }
 const blocked=checks.filter(x=>!x.ready).map(x=>x.name);
 return NextResponse.json({readOnly:true,goLiveReady:blocked.length===0,
  canAcceptLiveOrders,eligibleStyles:activeTitles.size+activeAdditionalTitles.size,
  eligibleVariants,emailSenderStatus,
  approvedStyles:styles.size,approvedVariants:approved.length,
  additionalApprovedStyles:additionalStyles.length,additionalApprovedVariants:additional.length,
  totalPriceApprovedStyles:styles.size+additionalStyles.length,
  totalPriceApprovedVariants:approved.length+additional.length,
  approvedVariantIds:approved.map(v=>v.variantId),
  heldStyles:held,unpricedStyles:unpriced,unverifiedStyles:unverified,totalCatalogStyles:DRAFT_PRODUCTS.length,checks,blocked,dbChecks,extraDbChecks,
  note:"Production-readiness audit only. Does not change Vercel environment, launch payments, publish merchandise, create orders or submit to Printify."
 },{headers});
}
