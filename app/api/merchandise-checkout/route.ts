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
const WELCOME_DISCOUNT_LIVE = false;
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
    if (!body || typeof body !== "object" || Array.isArray(body))
      return json({ error: "Invalid checkout request." }, 400);
    const productType = body.productType;
    const parsedType = parseMerchType(productType);
    if (!parsedType || String(body.variantId) !== String(parsedType.variantId) || body.quantity !== 1 ||
        body.designApproved !== true || body.approvalVersion !== "1")
      return json({ error: "Select an approved merchandise variant and approve your design." }, 400);
    const variantId = parsedType.variantId;
    // Customer-chosen print spot (owner, 12/21): released expansion products only.
    const chosenSpot = parsedType.spot;
    if ([38526,179114,261570,38037,87747,87633].includes(variantId)) return json({error:"This garment option has been discontinued."},409);
    if (variantId === 69369) return json({error:"This one-sided ceramic oval has been retired. Please choose a current ornament."},409);
    // Owner HOLD: Gildan 8800B youth polo variant has no verified one-chest-only shop cost.
    // No Stripe session, payment or manufacturing for this exact supplier variant.
    if (variantId === 120770) return json({error:"The youth polo is not approved for checkout."},409);
    const matches = [...getApprovedMerchCatalog(),...specialtySaleSkus(),...expansionSaleSkus(),...nextScreen11Skus(),...finalSixSkus(),...phoneCaseSkus(),...paperGoodsSaleSkus(),...candleSaleSkus(),...longSleeveReplacementSkus(),...youthCompetitorSkus(),...budgetGarmentSkus()].filter(v => v.variantId === variantId);
    const baby=await resolveBabyKidsVariant(variantId);
    const extra = matches.length === 0 && !baby ? additionalApprovedVariant(variantId) : null;
    if (chosenSpot && (matches.length !== 0 || baby || extra))
      return json({ error: "This product prints in one fixed spot. Please reload the page." }, 409);
    const releasedExpansion=matches.length===0&&!baby&&!extra
      ?await resolveExpansionSku(variantId,chosenSpot).catch(()=>null):null;
    if (chosenSpot && !releasedExpansion)
      return json({ error: "That print spot isn't available for this product right now." }, 409);
    let sku: ApprovedMerchSku | null = matches.length === 1
      ? longSleeveReplacementSku(variantId) ?? youthCompetitorSku(variantId) ?? budgetGarmentSku(variantId) ?? phoneCaseSku(variantId) ?? finalSixSku(variantId) ?? nextScreen11Sku(variantId) ?? expansionSaleSku(variantId) ?? paperGoodsSaleSku(variantId) ?? candleSaleSku(variantId) ?? specialtySaleSku(variantId) ?? getApprovedMerchSku(matches[0].title, variantId) : null;
    if (baby) {
      try{ sku=await verifyBabyKidsSupplierSku(variantId); }
      catch{ return json({error:"This Baby & Kids supplier option needs a fresh manufacturing-cost or print review."},409); }
    }
    if (extra) {
      try {
        // This owner-approved variant price is ONLY usable if present-day
        // supplier template costs, print area, US shipping and margin pass.
        sku = await verifyAdditionalSupplierSku(extra);
      } catch {
        return json({error:"This supplier price or shipping rate changed. Checkout is paused for this option."},409);
      }
    }
    if(releasedExpansion)sku=releasedExpansion;
    // Same $5 check the paid-order recorder runs, so a shopper is never
    // charged for an order that can't be recorded (owner 12/23).
    if(releasedExpansion){
      const allIn=releasedExpansion.itemPriceCents+releasedExpansion.estimatedShippingCents;
      if(allIn-(Math.ceil(allIn*.029)+30)-500<releasedExpansion.productionCostCents+releasedExpansion.estimatedShippingCents+100){
        await sendOwnerAlert("Checkout paused: "+releasedExpansion.title+" — "+releasedExpansion.option,
          "A shopper tried to buy "+releasedExpansion.title+" ("+releasedExpansion.option+") but the price no longer leaves your $5 after Printify's cost and shipping. Nothing was charged. Review this price in Management.",
          "checkout-margin-"+variantId+"-"+new Date().toISOString().slice(0,13));
        return json({ code:"SUPPLIER_PAUSED", error: "This item can't be ordered right now while we check it with our print partner. Nothing was charged." }, 409);
      }
    }
    if (!sku) return json({ error: "This merchandise variant is not approved for sale." }, 409);
    // Never take a payment for a supplier with a foreign or unknown location.
    try { await requireUSPrintifyProvider(sku.providerId); }
    catch { return json({error:"Only U.S. suppliers are permitted for NOVÉA orders."},409); }
    if (body.shippingMethod !== sku.shippingMethod)
      return json({ error: "Shipping choice does not match the approved product." }, 409);
    if (!uuid.test(body.artworkId ?? "") || !hashPattern.test(body.artworkHash ?? ""))
      return json({ error: "Please save and approve your artwork again." }, 400);
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: profile, error: profileError } = await admin.from("profiles")
      .select("id").eq("id", user.id).single();
    if (profileError || !profile) return json({ error: "Customer account could not be verified." }, 403);
    const { data: mouse, error: mouseError } = await admin.from("products")
      .select("seller_id").eq("id", "7967c4b3-75ce-47a5-b21d-263c6298d794").single();
    if (mouseError || !mouse?.seller_id) return json({ error: "Store configuration unavailable." }, 503);
    const { data: registered, error: productError } = await admin.from("products")
      .select("id,seller_id,title,price,status").eq("seller_id", mouse.seller_id)
      .eq("title", sku.title).limit(2);
    const acceptedBases = releasedExpansion?
       await expansionStyleRegisteredBases(sku.title):
       [baby ? baby.retailCents-baby.shippingCents:
       extra ? additionalMinimumPrice(sku.title):
       Math.min(...[...getApprovedMerchCatalog(),...specialtySaleSkus(),...expansionSaleSkus(),...nextScreen11Skus(),...finalSixSkus(),...phoneCaseSkus(),...paperGoodsSaleSkus(),...candleSaleSkus(),...longSleeveReplacementSkus(),...youthCompetitorSkus(),...budgetGarmentSkus()]
          .filter(v => v.title === sku.title).map(v => v.itemPriceCents))];
    // Existing products.price is an item-only internal allocation.
    // A recovered supplier variant has already verified the owner's
    // unmodified shipping-included customer price, U.S. manufacturing,
    // exact artwork geometry and $5 modeled contribution. Do not block
    // an active preexisting listing because that allocation used a
    // historical supplier shipping rate. Never change the displayed retail.
    const registeredCents=Math.round(Number(registered?.[0]?.price)*100);
    const registrationMatches=releasedExpansion
      ?Number.isSafeInteger(registeredCents)&&registeredCents>=100
      :acceptedBases.includes(registeredCents);
    if (productError || registered?.length !== 1 || registered[0].status !== "active" ||
        !registrationMatches)
      return json({ error: "This product is not yet registered for checkout." }, 503);
    const artworkPath = `${testMode ? "test" : "live"}/${productType}/${user.id}/${body.artworkId}.png`;
    const { data: artworkFile, error: artworkError } = await admin.storage.from("customer-artwork").download(artworkPath);
    if (artworkError || !artworkFile) return json({ error: "Approved artwork could not be verified." }, 409);
    const artwork = Buffer.from(await artworkFile.arrayBuffer());
    if (artwork.length < 33 || artwork.length > LARGE_ARTWORK_LIMIT ||
        !artwork.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
        artwork.toString("ascii",12,16) !== "IHDR" ||
        artwork.readUInt32BE(16) !== sku.printWidth ||
        artwork.readUInt32BE(20) !== sku.printHeight ||
        createHash("sha256").update(artwork).digest("hex") !== body.artworkHash)
      return json({ error: "Artwork changed or print dimensions do not match." }, 409);
    // Do not silently open a second paid checkout for the same exact SKU
    // when the customer has already purchased it recently. A deliberate
    // additional purchase is allowed only after a second confirmation.
    if (!testMode) {
      let prior;
      try {
        prior=await checkRecentPaidPurchase(admin,user.id,productType,body.artworkHash);
      } catch {
        return json({error:"We could not check your previous orders. No payment was started. Please try again."},503);
      }
      if(prior.sameDesign && body.confirmRepeatPurchase!==true)
        return json({
          code:"REPEAT_PURCHASE_CONFIRMATION_REQUIRED",
          error:"You already bought this exact design on this product in the last 7 days.",
          sameDesign:prior.sameDesign
        },409);
    }
    // Only one US item; the catalog estimate is a ceiling, not an
    // address-specific guarantee. Never charge if current supplier pricing
    // exceeds the owner-approved allowance.
    // Move the approved basic US shipping into the item price, instead of
    // collecting it as a separate charge. The all-in base total does not
    // increase over the former item + basic shipping total.
    const subtotal = sku.itemPriceCents;
    const includedShipping = sku.estimatedShippingCents;
    const displayPrice = roundMerchTotalTo99(subtotal,includedShipping);
    const roundingCents=displayPrice-subtotal-includedShipping;
    const total = displayPrice;
    const fee = Math.ceil(total * 0.029) + 30;
    if (!releasedExpansion && subtotal + roundingCents - sku.productionCostCents - fee < 500)
      return json({ error: "Supplier pricing requires review." }, 409);
    if (!extra&&!releasedExpansion) {
      // Owner 12/23: Printify sometimes has a short hiccup (HTTP 500, timeout).
      // Try the same check up to 3 times before pausing. A real change still
      // fails every time and stays paused. Nothing is ever swapped.
      let lastProblem="";
      let passed=false;
      for(let attempt=0;attempt<3&&!passed;attempt++){
        if(attempt>0)await new Promise(r=>setTimeout(r,attempt*1200));
        try {
        if(baby)await verifyBabyKidsSupplierSku(variantId);
        else if(longSleeveReplacementSku(variantId))await verifyLongSleeveReplacementSupplier(sku);
        else if(youthCompetitorSku(variantId))await verifyYouthCompetitorSupplier(sku);
        else if(budgetGarmentSku(variantId))await verifyBudgetGarment(sku);
        else if(phoneCaseSku(variantId))await verifyPhoneCaseSku(sku);
        else if(finalSixSku(variantId))await verifyFinalSixSku(sku);
        else if(nextScreen11Sku(variantId))await verifyNextScreen11Sku(sku);
        else if(expansionSaleSku(variantId))await verifyExpansionSupplierSku(sku);
        else if(paperGoodsSaleSku(variantId))await verifyPaperGoodsSupplierSku(sku);
        else if(candleSaleSku(variantId))await verifyCandleSupplierSku(sku);
        else await verifyCurrentSupplierSku(sku);
          passed=true;
        } catch(e) {
          lastProblem=e instanceof Error?e.message:String(e);
        }
      }
      if(!passed){
        const busy=/HTTP 5\d\d|HTTP 429|timeout|timed out|abort|fetch failed|ECONN|network/i.test(lastProblem);
        const hour=new Date().toISOString().slice(0,13);
        // One email per product per hour at most (Resend ignores repeats of the same key).
        await sendOwnerAlert(
          "Checkout paused: "+sku.title,
          "A shopper tried to buy "+sku.title+" (variant "+variantId+") and checkout was paused.\n\n"+
          (busy?"Printify looked busy (it failed 3 tries in a row). It usually clears on its own. Try Fix in Management later.\n\n"
               :"Printify's option or shipping rate no longer matches. Run Fix on this product in Management.\n\n")+
          "Nothing was charged. Problem: "+lastProblem.slice(0,300)+(testMode?"\n\n(Test checkout)":""),
          "checkout-paused-"+variantId+"-"+hour);
        return json(busy
          ? { code:"SUPPLIER_BUSY", error: "Our print partner is busy right now. Nothing was charged. Please try again in a few minutes." }
          : { code:"SUPPLIER_PAUSED", error: "This item can't be ordered right now while we check it with our print partner. Nothing was charged." }, 409);
      }
    }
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
      if(first&&cut>0&&cut<=includedShipping+roundingCents&&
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
            ? "US Standard Shipping (larger size)"
            : t.extraCents===0
            ? "FREE US "+(t.method==="economy"?"Economy":"Standard")+" Shipping"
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
          ? "Personalized merchandise, one item. Shipping for this larger size is added below."
          : "Personalized merchandise, one item. Basic US shipping included.",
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
