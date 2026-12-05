import "server-only";
import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchSku,getApprovedMerchCatalog } from "./keepsake-approved-merch";
import { paidAdditionalSku, additionalMinimumPrice } from "./additional-approved-merch";
import { getKeepsakeProduct } from "./keepsake-config";
import { notifyPartiesOfNewOrder } from "./owner-order-alert";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function reply(data:object,status=200){return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});}

/** Called only from the signature-verified existing Stripe keepsake webhook. */
export async function recordPaidMerchandise(
 event:Stripe.Event,stripe:Stripe,testMode:boolean
){
 const raw=event.data.object as Stripe.Checkout.Session;
 const productType=raw.metadata?.product??"";
 const m=/^merch-([1-9][0-9]{1,8})$/.exec(productType);
 if(!m)return reply({received:true,ignored:true});
 const variantId=Number(m[1]);
 const session=await stripe.checkout.sessions.retrieve(raw.id,{expand:["payment_intent.latest_charge"]});
 const meta=session.metadata??{};
 const matches=getApprovedMerchCatalog().filter(v=>v.variantId===variantId);
 const sku=matches.length===1?getApprovedMerchSku(matches[0].title,variantId):
   paidAdditionalSku(variantId,meta);
 if(!sku)return reply({error:"Merchandise product or paid supplier quote is not approved."},409);
 const config=getKeepsakeProduct(productType);
 if(session.livemode===testMode||session.mode!=="payment"||session.status!=="complete"||
    session.payment_status!=="paid")
  return reply({received:true,awaitingPayment:true});
 const payment=typeof session.payment_intent==="object"?session.payment_intent:null;
 if(!payment||payment.livemode===testMode||payment.status!=="succeeded"||
    typeof payment.latest_charge!=="object"||!payment.latest_charge)
  return reply({error:"Live payment confirmation incomplete."},409);
 const pmeta=payment.metadata??{};
 const shippingCents=Number(meta.shipping_cents),production=Number(meta.supplier_cost_cents);
 const productPrice=sku.itemPriceCents;
 const expectedTotal=productPrice+shippingCents;
 const fee=Math.ceil(expectedTotal*0.029)+30;
 if(meta.product!==productType||meta.merch_title!==sku.title||
    meta.blueprint_id!==String(sku.blueprintId)||meta.provider_id!==String(sku.providerId)||
    meta.variant_id!==String(variantId)||meta.price_cents!==String(productPrice)||
    meta.currency!=="usd"||meta.quantity!=="1"||
    meta.order_mode!==(testMode?"test":"live")||
    meta.test_order!==String(testMode)||meta.fulfillment!=="disabled"||
    meta.approval_version!=="1"||meta.design_approved!=="true"||
    meta.artwork_bucket!=="customer-artwork"||
    meta.shipping_method!==sku.shippingMethod||
    !Number.isSafeInteger(shippingCents)||shippingCents<0||shippingCents>10000||
    !Number.isSafeInteger(production)||production!==sku.productionCostCents||
    shippingCents!==sku.estimatedShippingCents||
    productPrice-production-fee<500||session.amount_total!==expectedTotal||
    payment.amount_received!==expectedTotal||session.currency!=="usd"||payment.currency!=="usd"||
    session.shipping_cost?.amount_total!==shippingCents ||
    !Object.entries(meta).every(([k,v])=>pmeta[k]===v))
  return reply({error:"Merchandise price or order metadata mismatch."},409);
 const charge=payment.latest_charge;
 if(typeof charge==="string"||!charge.paid||!charge.captured||charge.refunded||
    charge.disputed||charge.amount_refunded!==0||
    charge.amount_captured!==expectedTotal||charge.currency!=="usd")
  return reply({error:"Merchandise payment charge requires review."},409);
 const refunds=await stripe.refunds.list({payment_intent:payment.id,limit:100});
 if(refunds.has_more||refunds.data.some(v=>v.status!=="failed"&&v.status!=="canceled"))
  return reply({error:"Merchandise payment refund requires review."},409);
 const disputes=await stripe.disputes.list({charge:charge.id,limit:1});
 if(disputes.data.length)return reply({error:"Merchandise charge dispute requires review."},409);
 const buyer=meta.buyer_id,artworkId=meta.artwork_id;
 const approvedAt=Date.parse(meta.design_approved_at??"");
 if(!uuid.test(buyer??"")||!uuid.test(artworkId??"")||
    !/^[0-9a-f]{64}$/.test(meta.approved_artwork_hash??"")||
    !Number.isFinite(approvedAt)||approvedAt>(session.created+1)*1000||
    session.client_reference_id!==buyer)
  return reply({error:"Merchandise design approval requires review."},409);
 const path=(testMode?"test/":"live/")+productType+"/"+buyer+"/"+artworkId+".png";
 if(meta.artwork_path!==path)
  return reply({error:"Approved merchandise artwork path mismatch."},409);
 const supabaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!supabaseUrl||!service)return reply({error:"Merchandise order storage not configured."},503);
 const admin=createClient(supabaseUrl,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:mouse,error:mouseError}=await admin.from("products")
  .select("seller_id").eq("id","7967c4b3-75ce-47a5-b21d-263c6298d794").single();
 if(mouseError||!mouse?.seller_id||meta.seller_id!==mouse.seller_id)
  return reply({error:"Merchandise seller verification failed."},503);
 const {data:products,error:productError}=await admin.from("products")
  .select("id,seller_id,title,price,status").eq("seller_id",mouse.seller_id).eq("title",sku.title).limit(2);
 const existingPrices=getApprovedMerchCatalog().filter(v=>v.title===sku.title).map(v=>v.itemPriceCents);
 const expectedBase=existingPrices.length?Math.min(...existingPrices):additionalMinimumPrice(sku.title);
 if(productError||products?.length!==1||products[0].id!==meta.product_id||
    products[0].status!=="active"||Math.round(Number(products[0].price)*100)!==expectedBase)
  return reply({error:"Merchandise product record requires review."},503);
 async function currentOrder(){return admin.from("orders")
  .select("id,buyer_id,is_test,stripe_payment_intent_id,artwork_path,approved_artwork_hash,approval_version")
  .eq("stripe_session_id",session.id).maybeSingle();}
 const prior=await currentOrder();
 if(prior.error)return reply({error:"Merchandise order lookup failed."},503);
 if(prior.data){
  if(prior.data.buyer_id!==buyer||prior.data.is_test!==testMode||
    prior.data.stripe_payment_intent_id!==payment.id||prior.data.artwork_path!==path||
    prior.data.approved_artwork_hash!==meta.approved_artwork_hash||
    prior.data.approval_version!=="1")
    return reply({error:"Existing merchandise order conflict."},409);
  const shipping=await admin.from("order_shipping").select("order_id")
    .eq("order_id",prior.data.id).maybeSingle();
  if(shipping.error||!shipping.data)return reply({error:"Merchandise shipping reconciliation required."},503);
  return reply({received:true,alreadyRecorded:true,orderId:prior.data.id,fulfillmentEnabled:false});
 }
 const {data:art,error:artError}=await admin.storage.from("customer-artwork").download(path);
 if(artError||!art)return reply({error:"Merchandise artwork retrieval failed."},503);
 const bytes=Buffer.from(await art.arrayBuffer());
 if(bytes.length<33||bytes.length>4*1024*1024||
    !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10]))||
    bytes.toString("ascii",12,16)!=="IHDR"||
    bytes.readUInt32BE(16)!==config.printWidth||
    bytes.readUInt32BE(20)!==config.printHeight||
    createHash("sha256").update(bytes).digest("hex")!==meta.approved_artwork_hash)
  return reply({error:"Merchandise print artwork verification failed."},409);
 const details=session as unknown as {shipping_details?:{name?:string;address?:Stripe.Address}|null;
  collected_information?:{shipping_details?:{name?:string;address?:Stripe.Address}|null}|null};
 const shipping=details.collected_information?.shipping_details??details.shipping_details;
 const address=shipping?.address;
 const email=session.customer_details?.email,phone=session.customer_details?.phone;
 if(!shipping?.name?.trim()||!email?.trim()||!phone?.trim()||
    !address?.line1?.trim()||!address.city?.trim()||!address.state?.trim()||
    !address.postal_code?.trim()||address.country!=="US")
  return reply({error:"Complete US shipping information is required."},503);
 const order={
  buyer_id:buyer,seller_id:mouse.seller_id,product_id:products[0].id,
  product_name:config.name,product_type:productType,quantity:1,
  item_price:productPrice/100,shipping_amount:shippingCents/100,
  stripe_session_id:session.id,stripe_payment_intent_id:payment.id,
  artwork_path:path,design_approved_at:meta.design_approved_at,
  approved_artwork_hash:meta.approved_artwork_hash,approval_version:"1",
  is_test:testMode,printify_blueprint_id:sku.blueprintId,
  printify_provider_id:sku.providerId,printify_variant_id:variantId,
  currency:"usd",amount_paid_cents:expectedTotal,
  print_width:sku.printWidth,print_height:sku.printHeight
 };
 const shippingData={
  recipient_name:shipping.name,email,phone,address_line1:address.line1,
  address_line2:address.line2??null,city:address.city,state:address.state,
  postal_code:address.postal_code,country:"US"
 };
 const {data:orderId,error:insertError}=await admin.rpc("record_keepsake_order",
  {p_order:order,p_shipping:shippingData});
 if(insertError?.code==="23505"){
  const saved=await currentOrder();
  if(!saved.error&&saved.data&&saved.data.buyer_id===buyer&&
    saved.data.stripe_payment_intent_id===payment.id&&saved.data.approved_artwork_hash===meta.approved_artwork_hash)
   return reply({received:true,alreadyRecorded:true,orderId:saved.data.id,fulfillmentEnabled:false});
 }
 if(insertError||typeof orderId!=="string"){
  console.error("Merchandise order recording failed:",insertError?.code??"invalid_order_id");
  return reply({error:"Merchandise payment requires manual order reconciliation."},503);
 }
 if (!testMode) notifyPartiesOfNewOrder({
  buyerId: buyer,
  orderId,
  productName: config.name,
  amountPaidCents: expectedTotal,
  customerEmail: email ?? null,
  isTest: false
 });
 return reply({received:true,orderRecorded:true,orderId,fulfillmentEnabled:false});
}
