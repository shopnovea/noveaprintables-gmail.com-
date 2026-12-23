import {checkoutTaxCents} from "./stripe-tax";
import {parseMerchType} from "./merch-product-type";
import { LARGE_ARTWORK_LIMIT } from "./artwork-limits";
import {NOV_LEGACY_STYLES} from "./nov-legacy-styles";
import "server-only";
import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchSku,getApprovedMerchCatalog } from "./keepsake-approved-merch";
import { paidAdditionalSku, additionalMinimumPrice, additionalApprovedVariant } from "./additional-approved-merch";
import { getKeepsakeProduct } from "./keepsake-config";
import { notifyPartiesOfNewOrder } from "./owner-order-alert";
import { roundMerchTotalTo99 } from "./merch-pricing";
import {specialtySaleSku,specialtySaleSkus} from "./specialty-sale";
import {expansionSaleSku,expansionSaleSkus} from "./expansion-sale";
import {nextScreen11Sku,nextScreen11Skus} from "./next-screen-11-sale";
import {finalSixSku,finalSixSkus} from "./final-six-sale";
import {phoneCaseSku,phoneCaseSkus} from "./phone-case-sale";
import {paperGoodsSaleSku,paperGoodsSaleSkus} from "./paper-goods-sale";
import {candleSaleSku,candleSaleSkus} from "./candle-sale";
import {BABY_KIDS_SALE_OPTIONS} from "./baby-kids-sale-options";
import {resolveBabyKidsVariant} from "./baby-kids-variant-resolver";
import {verifyBabyKidsSupplierSku} from "./baby-kids-supplier-verification";
import {longSleeveReplacementSku,longSleeveReplacementSkus} from "./long-sleeve-replacement-sale";
import {youthCompetitorSku,youthCompetitorSkus} from "./youth-competitor-sale";
import {budgetGarmentSku,budgetGarmentSkus} from "./budget-garment-sale";
import {resolveKeepsakeProduct} from "./baby-kids-product";
import {resolveExpansionSku,expansionStyleRegisteredBases} from "./novea-expansion-sale";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function reply(data:object,status=200){return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});}

/** Called only from the signature-verified existing Stripe keepsake webhook. */
export async function recordPaidMerchandise(
 event:Stripe.Event,stripe:Stripe,testMode:boolean
){
 const raw=event.data.object as Stripe.Checkout.Session;
 const productType=raw.metadata?.product??"";
 const parsedType=parseMerchType(productType);
 if(!parsedType)return reply({received:true,ignored:true});
 const variantId=parsedType.variantId;
 // Customer-chosen print spot: the SAME spot checkout verified (expansion only).
 const chosenSpot=parsedType.spot;
 const session=await stripe.checkout.sessions.retrieve(raw.id,{expand:["payment_intent.latest_charge"]});
 const meta=session.metadata??{};
 const matches=[...getApprovedMerchCatalog(),...specialtySaleSkus(),...expansionSaleSkus(),...nextScreen11Skus(),...finalSixSkus(),...phoneCaseSkus(),...paperGoodsSaleSkus(),...candleSaleSkus(),...longSleeveReplacementSkus(),...youthCompetitorSkus(),...budgetGarmentSkus()].filter(v=>v.variantId===variantId);
 const baby=await resolveBabyKidsVariant(variantId);
 const releasedExpansion=matches.length===0&&!baby&&!additionalApprovedVariant(variantId)
   ?await resolveExpansionSku(variantId,chosenSpot).catch(()=>null):null;
 if(chosenSpot&&!releasedExpansion)return reply({error:"Chosen print spot could not be verified for this payment."},409);
 const sku=baby?await verifyBabyKidsSupplierSku(variantId).catch(()=>null):
   matches.length===1?(longSleeveReplacementSku(variantId)??youthCompetitorSku(variantId)??budgetGarmentSku(variantId)??phoneCaseSku(variantId)??finalSixSku(variantId)??nextScreen11Sku(variantId)??expansionSaleSku(variantId)??paperGoodsSaleSku(variantId)??candleSaleSku(variantId)??specialtySaleSku(variantId)??getApprovedMerchSku(matches[0].title,variantId)):
   releasedExpansion??paidAdditionalSku(variantId,meta);
 if(!sku)return reply({error:"Merchandise product or paid supplier quote is not approved."},409);
 let config;
 try{config=await resolveKeepsakeProduct(productType);}
 catch{return reply({error:"Verified print configuration unavailable for recording this payment."},503);}
 if(session.livemode===testMode||session.mode!=="payment"||session.status!=="complete"||
    session.payment_status!=="paid")
  return reply({received:true,awaitingPayment:true});
 const payment=typeof session.payment_intent==="object"?session.payment_intent:null;
 if(!payment||payment.livemode===testMode||payment.status!=="succeeded"||
    typeof payment.latest_charge!=="object"||!payment.latest_charge)
  return reply({error:"Live payment confirmation incomplete."},409);
 const pmeta=payment.metadata??{};
 const baseShipping=Number(meta.shipping_cents),production=Number(meta.supplier_cost_cents);
 const rounded99=meta.shipping_policy==="included-basic-99-v1";
 const included=meta.shipping_policy==="included-basic-v1"||rounded99;
 const productPrice=sku.itemPriceCents;
 const verifiedTotal=rounded99?roundMerchTotalTo99(productPrice,sku.estimatedShippingCents)
   :productPrice+sku.estimatedShippingCents;
 const roundingCents=verifiedTotal-productPrice-sku.estimatedShippingCents;
 if(rounded99&&(meta.rounding_cents!==String(roundingCents)||
   meta.checkout_display_price_cents!==String(verifiedTotal)))
   return reply({error:"Rounded merchandise price does not match checkout."},409);
 let shippingCents=baseShipping;
 let chargedShipping=baseShipping;
 let selectedPrintifyMethod:number|null=null;
 if(included){
   const rateId=typeof session.shipping_cost?.shipping_rate==="string"
     ?session.shipping_cost.shipping_rate
     :session.shipping_cost?.shipping_rate?.id;
   if(!rateId)return reply({error:"Selected shipping service missing."},409);
   let tiers:Array<{method:string;printifyMethod:number;supplierCents:number;extraCents:number}>;
   try{tiers=JSON.parse(meta.delivery_tiers||"");}catch{
     return reply({error:"Approved shipping options are missing."},409);
   }
   // Big rug sizes (owner 12/23): one tier, the shopper paid the exact rate.
   const paidShip=sku.paidShippingCents;
   const paidOk=paidShip!==undefined&&sku.estimatedShippingCents===0&&tiers?.length===1&&
      tiers[0].supplierCents===paidShip&&tiers[0].extraCents===paidShip;
   if(!Array.isArray(tiers)||tiers.length<1||tiers.length>3||
      tiers[0].method!==sku.shippingMethod||
      (paidShip===undefined&&(tiers[0].supplierCents!==sku.estimatedShippingCents||tiers[0].extraCents!==0))||
      (paidShip!==undefined&&!paidOk)||tiers[0].printifyMethod!==(sku.shippingMethod==="economy"?4:1)||
      !tiers.every(t=>["economy","standard","priority"].includes(t.method)&&
        Number.isSafeInteger(t.supplierCents)&&t.supplierCents>=0&&t.supplierCents<=10000&&
        Number.isSafeInteger(t.extraCents)&&t.extraCents>=0&&t.extraCents<=10000&&
        t.supplierCents===sku.estimatedShippingCents+t.extraCents&&
        t.printifyMethod===(t.method==="economy"?4:t.method==="priority"?2:1)))
     return reply({error:"Shipping quote validation failed."},409);
   const rate=await stripe.shippingRates.retrieve(rateId);
   const chosen=tiers.find(t=>rate.metadata?.novea_method===t.method);
   if(!chosen||rate.type!=="fixed_amount"||
      rate.fixed_amount?.currency!=="usd"||
      rate.fixed_amount?.amount!==chosen.extraCents||
      rate.metadata?.novea_variant!==String(variantId)||
      rate.metadata?.novea_supplier_cents!==String(chosen.supplierCents)||
      rate.metadata?.novea_extra_cents!==String(chosen.extraCents)||
      rate.metadata?.novea_printify!==String(chosen.printifyMethod)||
      meta.included_shipping_cents!==String(sku.estimatedShippingCents))
     return reply({error:"Selected shipping upgrade mismatch."},409);
   // Internally allocate the included basic delivery to shipping so the
   // existing registered product price and order ledger remain consistent.
   // Stripe shows the entire base amount as the product price, with only an
   // optional faster service as a distinct charge.
   shippingCents=chosen.supplierCents;
   chargedShipping=chosen.extraCents;
   selectedPrintifyMethod=chosen.printifyMethod;
 } else if(meta.shipping_policy){
   return reply({error:"Unknown shipping policy."},409);
 }
 // First-order welcome discount (owner 12/23): exactly 10% of the shown
 // price, in cents, taken from the included shipping allowance. Older
 // checkouts have no welcome field and must have no discount at all.
 const welcome=meta.welcome_discount_cents===undefined?0:Number(meta.welcome_discount_cents);
 if(!Number.isSafeInteger(welcome)||welcome<0||
    (welcome>0&&(welcome!==Math.round(verifiedTotal*0.10)||welcome>baseShipping+roundingCents))||
    (session.total_details?.amount_discount??0)!==welcome)
   return reply({error:"Merchandise discount does not match checkout."},409);
 const expectedTotal=productPrice+shippingCents+roundingCents-welcome;
 const fee=Math.ceil(expectedTotal*0.029)+30;
 // Sales tax collected by Stripe Tax goes to the state; the order keeps the
 // pre-tax amount, and the charge must equal that amount plus the tax.
 let taxCents=0;
 try{taxCents=checkoutTaxCents(session,expectedTotal);}
 catch{return reply({error:"Merchandise sales tax amount requires review."},409);}
 const chargedTotal=expectedTotal+taxCents;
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
    baseShipping!==sku.estimatedShippingCents||
    productPrice+roundingCents-welcome-production-fee<(welcome>0?0:500)||session.amount_total!==chargedTotal||
    payment.amount_received!==chargedTotal||session.currency!=="usd"||payment.currency!=="usd"||
    session.shipping_cost?.amount_total!==chargedShipping ||
    !Object.entries(meta).every(([k,v])=>pmeta[k]===v))
  return reply({error:"Merchandise price or order metadata mismatch."},409);
 const charge=payment.latest_charge;
 if(typeof charge==="string"||!charge.paid||!charge.captured||charge.refunded||
    charge.disputed||charge.amount_refunded!==0||
    charge.amount_captured!==chargedTotal||charge.currency!=="usd")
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
 const existingPrices=[...getApprovedMerchCatalog(),...specialtySaleSkus(),...expansionSaleSkus(),...nextScreen11Skus(),...finalSixSkus(),...phoneCaseSkus(),...paperGoodsSaleSkus(),...candleSaleSkus(),...longSleeveReplacementSkus(),...youthCompetitorSkus(),...budgetGarmentSkus()]
  .filter(v=>v.title===sku.title).map(v=>v.itemPriceCents)
  .concat(BABY_KIDS_SALE_OPTIONS.filter(v=>v.title===sku.title)
    .map(v=>v.retailCents-v.shippingCents));
 // An older product moved onto the newer system keeps its original
 // registration row (and approved price); the exact price of the paid
 // option is still verified against the supplier record above.
 const olderMoved=!!releasedExpansion&&NOV_LEGACY_STYLES.some(x=>x.title===sku.title);
 // Newer styles: the record's price is the style's registration marker:
 // its current minimum base, or its earlier one after an owner price change
 // (same list checkout accepts).
 const acceptedBases=releasedExpansion?await expansionStyleRegisteredBases(sku.title):
   [existingPrices.length?Math.min(...existingPrices):additionalMinimumPrice(sku.title)];
 if(productError||products?.length!==1||products[0].id!==meta.product_id||
    products[0].status!=="active"||(olderMoved?Number(products[0].price)<1:!acceptedBases.includes(Math.round(Number(products[0].price)*100))))
  return reply({error:"Merchandise product record requires review."},503);
 async function currentOrder(){return admin.from("orders")
  .select("id,buyer_id,is_test,stripe_payment_intent_id,artwork_path,approved_artwork_hash,approval_version,printify_shipping_method")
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
  if(included&&prior.data.printify_shipping_method!==selectedPrintifyMethod){
    if(prior.data.printify_shipping_method!==null)
      return reply({error:"Paid shipping service requires review."},409);
    const saved=await admin.from("orders").update({printify_shipping_method:selectedPrintifyMethod})
      .eq("id",prior.data.id).is("printify_shipping_method",null)
      .select("id").maybeSingle();
    if(saved.error||!saved.data)return reply({error:"Unable to preserve paid shipping speed."},503);
  }
  return reply({received:true,alreadyRecorded:true,orderId:prior.data.id,fulfillmentEnabled:false});
 }
 const {data:art,error:artError}=await admin.storage.from("customer-artwork").download(path);
 if(artError||!art)return reply({error:"Merchandise artwork retrieval failed."},503);
 const bytes=Buffer.from(await art.arrayBuffer());
 if(bytes.length<33||bytes.length>LARGE_ARTWORK_LIMIT||
    !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||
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
  product_name:rounded99?config.name+" · Basic US shipping included":config.name,
  product_type:productType,quantity:1,
  // Retain the approved base item price for existing database and
  // fulfillment validations. The internal shipping allocation includes
  // the rounding increment; Stripe charges $0 for basic delivery.
  item_price:productPrice/100,shipping_amount:(shippingCents+roundingCents-welcome)/100,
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
 if(included){
   const saved=await admin.from("orders").update({printify_shipping_method:selectedPrintifyMethod})
     .eq("id",orderId).is("printify_shipping_method",null)
     .select("id").maybeSingle();
   if(saved.error||!saved.data)
     return reply({error:"Paid order delivery selection must be reconciled."},503);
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
