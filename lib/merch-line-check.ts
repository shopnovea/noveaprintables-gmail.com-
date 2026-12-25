import "server-only";
import { stripeTaxCode } from "./stripe-tax";
import { sendOwnerAlert } from "./owner-alerts";
import { parseMerchType } from "./merch-product-type";
import { LARGE_ARTWORK_LIMIT } from "./artwork-limits";
import { NextResponse } from "next/server";
import {checkRecentPaidPurchase} from "./checkout-repeat-protection";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog, getApprovedMerchSku } from "./keepsake-approved-merch";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";
import { additionalApprovedVariant, additionalMinimumPrice, verifyAdditionalSupplierSku } from "./additional-approved-merch";
import { verifyCurrentSupplierSku } from "./merch-supplier-verification";
import {expansionSaleSkus,expansionSaleSku} from "./expansion-sale";
import {verifyExpansionSupplierSku} from "./expansion-supplier-verification";
import {nextScreen11Sku,nextScreen11Skus} from "./next-screen-11-sale";
import {verifyNextScreen11Sku} from "./next-screen-11-verification";
import {finalSixSku,finalSixSkus} from "./final-six-sale";
import {verifyFinalSixSku} from "./final-six-verification";
import {phoneCaseSkus,phoneCaseSku} from "./phone-case-sale";
import {verifyPhoneCaseSku} from "./phone-case-verification";
import {paperGoodsSaleSku,paperGoodsSaleSkus} from "./paper-goods-sale";
import {verifyPaperGoodsSupplierSku} from "./paper-goods-verification";
import {candleSaleSku,candleSaleSkus} from "./candle-sale";
import {verifyCandleSupplierSku} from "./candle-supplier-verification";
import { getKeepsakeMode, getKeepsakeStripeKey, fulfillmentEnabled} from "./keepsake-config";
import { includedUSShippingTiers, type MerchDeliveryTier } from "./merch-shipping-included";
import { roundMerchTotalTo99 } from "./merch-pricing";
import { customerProductName } from "./customer-product-name";
import {specialtySaleSku,specialtySaleSkus} from "./specialty-sale";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import {resolveBabyKidsVariant} from "./baby-kids-variant-resolver";
import {verifyBabyKidsSupplierSku} from "./baby-kids-supplier-verification";
import {longSleeveReplacementSku,longSleeveReplacementSkus,verifyLongSleeveReplacementSupplier} from "./long-sleeve-replacement-sale";
import {youthCompetitorSku,youthCompetitorSkus,verifyYouthCompetitorSupplier} from "./youth-competitor-sale";
import {budgetGarmentSku,budgetGarmentSkus,verifyBudgetGarment} from "./budget-garment-sale";
import {resolveExpansionSku,expansionStyleRegisteredBases} from "./novea-expansion-sale";


const headers = { "Cache-Control": "private, no-store" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hashPattern = /^[0-9a-f]{64}$/;
function json(value: object, status = 200) { return NextResponse.json(value, { status, headers }); }

/** Every check a single merchandise item must pass before payment: approved
 * variant, supplier still matches, U.S. printer, registered product, the exact
 * saved artwork and the $5 rule. Shared by single-item checkout and the cart
 * (owner 12/25), so both run the very same checks. Returns a ready reply on
 * any problem, otherwise the verified line. Nothing is charged here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function checkMerchLine(body: any, user: { id: string; email?: string | null }, testMode: boolean,
  url: string, service: string, opts: { skipRepeatCheck?: boolean } = {}) {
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
    if (!testMode && !opts.skipRepeatCheck) {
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
    return { sku, variantId, productType, displayPrice, subtotal, includedShipping, roundingCents, total,
      admin, mouse, registered, artworkPath, releasedExpansion: !!releasedExpansion };
}
