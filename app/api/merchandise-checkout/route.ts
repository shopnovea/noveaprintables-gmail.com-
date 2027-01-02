import { noFirstOrderDiscount } from "../../../lib/business-info";
import { stripeTaxCode } from "../../../lib/stripe-tax";
import { sendOwnerAlert } from "../../../lib/owner-alerts";
import { parseMerchType } from "../../../lib/merch-product-type";
import { LARGE_ARTWORK_LIMIT } from "../../../lib/artwork-limits";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import {checkRecentPaidPurchase} from "../../../lib/checkout-repeat-protection";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog, getApprovedMerchSku } from "../../../lib/keepsake-approved-merch";
import type { ApprovedMerchSku } from "../../../lib/keepsake-approved-merch";
import { additionalApprovedVariant, additionalMinimumPrice, verifyAdditionalSupplierSku } from "../../../lib/additional-approved-merch";
import { verifyCurrentSupplierSku } from "../../../lib/merch-supplier-verification";
import {expansionSaleSkus,expansionSaleSku} from "../../../lib/expansion-sale";
import {verifyExpansionSupplierSku} from "../../../lib/expansion-supplier-verification";
import {nextScreen11Sku,nextScreen11Skus} from "../../../lib/next-screen-11-sale";
import {verifyNextScreen11Sku} from "../../../lib/next-screen-11-verification";
import {finalSixSku,finalSixSkus} from "../../../lib/final-six-sale";
import {verifyFinalSixSku} from "../../../lib/final-six-verification";
import {phoneCaseSkus,phoneCaseSku} from "../../../lib/phone-case-sale";
import {verifyPhoneCaseSku} from "../../../lib/phone-case-verification";
import {paperGoodsSaleSku,paperGoodsSaleSkus} from "../../../lib/paper-goods-sale";
import {verifyPaperGoodsSupplierSku} from "../../../lib/paper-goods-verification";
import {candleSaleSku,candleSaleSkus} from "../../../lib/candle-sale";
import {verifyCandleSupplierSku} from "../../../lib/candle-supplier-verification";
import { getKeepsakeMode, getKeepsakeStripeKey, fulfillmentEnabled} from "../../../lib/keepsake-config";
import { includedUSShippingTiers, type MerchDeliveryTier } from "../../../lib/merch-shipping-included";
import { roundMerchTotalTo99 } from "../../../lib/merch-pricing";
import { checkMerchLine } from "../../../lib/merch-line-check";
import { customerProductName } from "../../../lib/customer-product-name";
import {specialtySaleSku,specialtySaleSkus} from "../../../lib/specialty-sale";
import {requireUSPrintifyProvider} from "../../../lib/us-supplier-only";
import {resolveBabyKidsVariant} from "../../../lib/baby-kids-variant-resolver";
import {verifyBabyKidsSupplierSku} from "../../../lib/baby-kids-supplier-verification";
import {longSleeveReplacementSku,longSleeveReplacementSkus,verifyLongSleeveReplacementSupplier} from "../../../lib/long-sleeve-replacement-sale";
import {youthCompetitorSku,youthCompetitorSkus,verifyYouthCompetitorSupplier} from "../../../lib/youth-competitor-sale";
import {budgetGarmentSku,budgetGarmentSkus,verifyBudgetGarment} from "../../../lib/budget-garment-sale";
import {resolveExpansionSku,expansionStyleRegisteredBases} from "../../../lib/novea-expansion-sale";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hashPattern = /^[0-9a-f]{64}$/;
/** First-order 10% off for real shoppers. Off until the owner's test passes. */
const WELCOME_DISCOUNT_LIVE = true;
function json(value: object, status = 200) { return NextResponse.json(value, { status, headers }); }

export async function POST(request: Request) {
  try {
    // An explicit release gate prevents collecting money until merchandise
    // registration, webhook recording and manual fulfillment have passed QA.
    const requestBody = await request.clone().json().catch(() => null);
    const testMode = requestBody?.testCheckout === true;
    if (!testMode && (process.env.MERCH_CHECKOUT_ENABLED !== "true" ||
        getKeepsakeMode() !== "live" || !fulfillmentEnabled()))
      return json({ error: "Merchandise checkout is not available yet." }, 503);
    const stripeKey = testMode
      ? process.env.STRIPE_TEST_SECRET_KEY?.trim()
      : getKeepsakeStripeKey();
    const webhookSecret = testMode ? process.env.KEEPSAKE_TEST_WEBHOOK_SECRET
      : process.env.KEEPSAKE_WEBHOOK_SECRET;
    if (!stripeKey ||
        !(testMode ? stripeKey.startsWith("sk_test_") :
          (stripeKey.startsWith("sk_live_") || stripeKey.startsWith("rk_live_"))) ||
        !webhookSecret?.startsWith("whsec_"))
      return json({ error: testMode ? "Stripe test checkout is not configured." :
        "Live payment configuration is incomplete." }, 503);
    // Never charge a live customer unless an authenticated owner can
    // manually fulfill their order through the configured Printify shop.
    if (!testMode && (
        !process.env.KEEPSAKE_OWNER_EMAIL?.trim() ||
        !process.env.PRINTIFY_API_TOKEN?.trim() ||
        !/^\d+$/.test(process.env.printify_shop_id?.trim() ?? "")
      ))
      return json({ error: "Merchandise fulfillment is not configured." }, 503);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anon || !service) return json({ error: "Customer storage is not configured." }, 503);
    const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer) return json({ error: "Please sign in before checkout." }, 401);
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !user?.email_confirmed_at || !user.email)
      return json({ error: "Please sign in with a confirmed email." }, 401);
    if (testMode && (!process.env.KEEPSAKE_OWNER_EMAIL ||
        user.email.trim().toLowerCase() !== process.env.KEEPSAKE_OWNER_EMAIL.trim().toLowerCase()))
      return json({ error: "Only the verified owner can run simulated payments." }, 403);
    const body = requestBody;
    const checked = await checkMerchLine(body, user, testMode, url, service);
    if (checked instanceof Response) return checked;
    const { sku, variantId, productType, displayPrice, subtotal, includedShipping, roundingCents, total,
      admin, mouse, registered, artworkPath } = checked;
    // Owner 12/23: 10% off a shopper's FIRST order, taken off automatically.
    // First = this account has never had a real (non-test) order. The cut is
    // exact cents, comes out of the included shipping allowance (so the item
    // price on the order stays the approved price) and never makes a loss.
    let welcomeCents=0;
    {
      const cut=Math.round(displayPrice*0.10);
      let first=testMode;
      // Live shoppers get it only after the owner's test-card order passes.
      if(!testMode&&WELCOME_DISCOUNT_LIVE){
        const {data:past,error:pastError}=await admin.from("orders").select("id")
          .eq("buyer_id",user.id).eq("is_test",false).limit(1);
        first=!pastError&&(past??[]).length===0;
      }
      const feeAfter=Math.ceil((total-cut)*0.029)+30;
      if(first&&!noFirstOrderDiscount(sku.title)&&cut>0&&cut<=includedShipping+roundingCents&&
         subtotal+roundingCents-cut-sku.productionCostCents-feeAfter>=0)
        welcomeCents=cut;
    }
    // Big rug sizes: the shopper pays the exact Standard rate (owner 12/23).
    const paidShip=sku.paidShippingCents;
    const deliveryTiers:MerchDeliveryTier[]=paidShip!==undefined
      ? [{method:sku.shippingMethod,printifyMethod:sku.shippingMethod==="economy"?4:1,supplierCents:paidShip,extraCents:paidShip}]
      : await includedUSShippingTiers(sku);
    const shippingOptions:Stripe.Checkout.SessionCreateParams.ShippingOption[]=
      deliveryTiers.map(t=>({
        shipping_rate_data:{
          type:"fixed_amount",
          display_name:paidShip!==undefined
            ? "US "+(t.method==="economy"?"Economy":"Standard")+" Shipping"
            : t.extraCents===0
            ? "US "+(t.method==="economy"?"Economy":"Standard")+" Shipping"
            : "US "+(t.method==="priority"?"Priority":"Standard")+" (faster)",
          fixed_amount:{amount:t.extraCents,currency:"usd"},
          tax_behavior:"exclusive",
          metadata:{
            novea_variant:String(variantId),novea_method:t.method,
            novea_printify:String(t.printifyMethod),
            novea_supplier_cents:String(t.supplierCents),
            novea_extra_cents:String(t.extraCents)
          }
        }
      }));
    const stripe = new Stripe(stripeKey);
    const approvedAt = new Date().toISOString();
    // One fixed-amount coupon per discount size, made once and reused.
    let welcomeCoupon:string|undefined;
    if(welcomeCents>0){
      const id="NOVEA_WELCOME10_"+welcomeCents;
      try{await stripe.coupons.retrieve(id);welcomeCoupon=id;}
      catch{
        try{await stripe.coupons.create({id,amount_off:welcomeCents,currency:"usd",duration:"once",
          name:"Welcome! 10% off your first order"});welcomeCoupon=id;}
        catch{try{await stripe.coupons.retrieve(id);welcomeCoupon=id;}catch{welcomeCoupon=undefined;}}
      }
      if(!welcomeCoupon)welcomeCents=0;
    }
    const metadata = {
      buyer_id: user.id, seller_id: mouse.seller_id, product_id: registered[0].id,
      product: productType, merch_title: sku.title,
      blueprint_id: String(sku.blueprintId), provider_id: String(sku.providerId),
      variant_id: String(variantId), artwork_id: body.artworkId,
      artwork_bucket: "customer-artwork", artwork_path: artworkPath,
      design_approved: "true", design_approved_at: approvedAt,
      approved_artwork_hash: body.artworkHash, approval_version: "1",
      test_order: String(testMode), fulfillment: "disabled", order_mode: testMode ? "test" : "live",
      // Keep original approved SKU amounts for paid webhook verification;
      // all-in item amount and selected upgrade are independently verified.
      price_cents: String(subtotal), supplier_cost_cents: String(sku.productionCostCents),
      shipping_cents: String(includedShipping), shipping_method: sku.shippingMethod,
      shipping_policy: "included-basic-99-v1",
      rounding_cents: String(roundingCents),
      checkout_display_price_cents: String(displayPrice),
      included_shipping_cents: String(includedShipping),
      delivery_tiers: JSON.stringify(deliveryTiers),
      quantity: "1", currency: "usd",
      ...(welcomeCents>0?{welcome_discount_cents:String(welcomeCents)}:{})
    };
    const session = await stripe.checkout.sessions.create({
      mode: "payment", payment_method_types: ["card"],
      customer_email: user.email, client_reference_id: user.id,
      // Sales tax (Massachusetts) is added on top by Stripe Tax; never part of the price.
      automatic_tax: { enabled: true },
      line_items: [{ price_data: { currency: "usd", tax_behavior: "exclusive", product_data: {
        name: "NOVÉA Personalized " + customerProductName(sku.title) + " — " + sku.option,
        description: paidShip!==undefined
          ? "Personalized merchandise, one item. Shipping is added below."
          : "Personalized merchandise, one item.",
        tax_code: stripeTaxCode(sku.title) }, unit_amount: displayPrice }, quantity: 1 }],
      phone_number_collection: { enabled: true },
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: shippingOptions,
      ...(welcomeCoupon&&welcomeCents>0?{discounts:[{coupon:welcomeCoupon}]}:{}),
      metadata, payment_intent_data: { metadata },
      success_url: testMode ? "https://noveaodelis.com/admin?merch_test_session={CHECKOUT_SESSION_ID}" : "https://noveaodelis.com/my-orders?checkout=success&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://noveaodelis.com/creative-studio/products/editor?variant=" + variantId + (testMode ? "&checkout=test_cancelled" : "&checkout=cancelled")
    }, { idempotencyKey: (testMode ? "merch-test-" : "merch-live-") + user.id + "-" + body.artworkId + "-" + variantId + "-" + displayPrice + "-included-basic-99-tax-v1" + (welcomeCents>0 ? "-welcome" + welcomeCents : "") });
    if (!session.url) return json({ error: "Unable to start payment." }, 503);
    return json({ success: true, url: session.url, testMode,
      orderMode: testMode ? "test" : "live", artworkId: body.artworkId });
  } catch (error) {
    console.error("Merchandise checkout error", error);
    return json({ error: "Unable to start merchandise checkout." }, 503);
  }
}
