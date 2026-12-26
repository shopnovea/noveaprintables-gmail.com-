import { NextResponse } from "next/server";
import { roundMerchTotalTo99 } from "../../../lib/merch-pricing";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog } from "../../../lib/keepsake-approved-merch";
import { getKeepsakeMode, KEEPSAKE_PRODUCTS, fulfillmentEnabled} from "../../../lib/keepsake-config";
import { additionalApprovedVariant, additionalMinimumPrice, verifyAdditionalSupplierSku } from "../../../lib/additional-approved-merch";
import {specialtySaleSkus,isSpecialtyVariant} from "../../../lib/specialty-sale";
import {verifyCurrentSupplierSku} from "../../../lib/merch-supplier-verification";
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
import {requireUSPrintifyProvider} from "../../../lib/us-supplier-only";
import {resolveBabyKidsVariant} from "../../../lib/baby-kids-variant-resolver";
import {verifyBabyKidsSupplierSku} from "../../../lib/baby-kids-supplier-verification";
import {longSleeveReplacementSkus,verifyLongSleeveReplacementSupplier} from "../../../lib/long-sleeve-replacement-sale";
import {youthCompetitorSku,youthCompetitorSkus,verifyYouthCompetitorSupplier} from "../../../lib/youth-competitor-sale";
import {budgetGarmentSku,budgetGarmentSkus,verifyBudgetGarment} from "../../../lib/budget-garment-sale";
import {resolveExpansionSku,expansionStyleRegisteredBases,expansionReason} from "../../../lib/novea-expansion-sale";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
// Same answer for every shopper: let Vercel's edge reuse it for 5 minutes
// instead of re-asking Printify on every click (keeps hosting costs down).
const headers = { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" };
/** `reason` is a short code (never costs or supplier secrets) so the owner
 * can see WHY an option can't be ordered. */
function unavailable(reason = "unknown") {
  return NextResponse.json({ available: false, reason }, { headers });
}

/** Read-only, exact-variant public checkout availability. No payment actions. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const diagnostic = params.get("diagnostic") === "readiness"; // Vercel logs only; response unchanged.
  const rawId = params.get("variantId");
  if (!rawId || !/^[1-9][0-9]{1,8}$/.test(rawId)) return unavailable("bad_id");
  const variantId = Number(rawId);
  let thrown="";
  if ([38526,179114,261570,38037,87747,87633].includes(variantId)) return unavailable("retired"); // Discontinued unverified garments.
  if (variantId === 69369) return unavailable("retired"); // One-sided oval retired; no new checkout.
  if (variantId === 120770) return unavailable("held"); // Youth polo held: unverified single-chest supplier cost.
  const approved = [...getApprovedMerchCatalog(),...specialtySaleSkus(),...expansionSaleSkus(),...nextScreen11Skus(),...finalSixSkus(),...phoneCaseSkus(),...paperGoodsSaleSkus(),...candleSaleSkus(),...longSleeveReplacementSkus(),...youthCompetitorSkus(),...budgetGarmentSkus()];
  const matches = approved.filter(v => v.variantId === variantId);
  const baby=await resolveBabyKidsVariant(variantId);
  const extra = matches.length === 0 && !baby ? additionalApprovedVariant(variantId) : null;
  // Release only exact owner-quoted variants whose original private Printify
  // shop cost, present-day U.S. shipping and print layout agree.
  const expansionSku = matches.length===0&&!extra&&!baby
    ? await resolveExpansionSku(variantId).catch(e=>{thrown=(e instanceof Error?e.message:"error").replace(/[^\w .:-]/g,"").slice(0,60);return null;}):null;
  if (matches.length !== 1 && !extra && !baby && !expansionSku) return unavailable("not_on_sale"+(thrown?":error "+thrown:expansionReason?":"+expansionReason:""));
  // Mirror the existing Stripe checkout contribution floor BEFORE listing
  // a product as purchasable. Never expose an approved price if its
  // manufacturing, included U.S. delivery and estimated card fees leave
  // less than the existing $5 pre-overhead contribution allowance.
  // Extra and baby SKUs have separate live cost checks below.
  const fixed=matches.length===1&&!baby?matches[0]:expansionSku;
  if(fixed&&!expansionSku){
    const total=roundMerchTotalTo99(fixed.itemPriceCents,
      fixed.estimatedShippingCents);
    const cardFees=Math.ceil(total*0.029)+30;
    if(total-fixed.productionCostCents-fixed.estimatedShippingCents-
        cardFees<500)return unavailable("under_5_profit");
  }
  const title = baby?.title ?? extra?.title ?? expansionSku?.title ?? matches[0].title;

  const readiness = {
    checkoutEnabled:process.env.MERCH_CHECKOUT_ENABLED === "true",
    orderLive:getKeepsakeMode()==="live",
    fulfillmentManual:fulfillmentEnabled(),
    webhookConfigured:!!process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"),
    liveStripeConfigured:!!(process.env.STRIPE_SECRET_KEY?.trim().startsWith("sk_live_") ||
      process.env.STRIPE_SECRET_KEY?.trim().startsWith("rk_live_")),
    ownerConfigured:!!process.env.KEEPSAKE_OWNER_EMAIL?.trim(),
    printifyConfigured:!!process.env.PRINTIFY_API_TOKEN?.trim(),
    printifyShopConfigured:/^[0-9]+$/.test(process.env.printify_shop_id?.trim() ?? ""),
  };
  if (Object.values(readiness).some(v=>!v)) {
    if (diagnostic) console.warn("NOVÉA checkout readiness: configuration",{
      variantId, title, readiness
    });
    return unavailable("checkout_setup");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) {
    if(diagnostic)console.warn("NOVÉA checkout readiness: database credentials not configured",{variantId,title});
    return unavailable("database_setup");
  }
  try {
    await requireUSPrintifyProvider(baby?.providerId ?? extra?.providerId ?? expansionSku?.providerId ?? matches[0].providerId);
    const db = createClient(url, service, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: mouse, error: mouseError } = await db.from("products")
      .select("seller_id").eq("id", KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
    if (mouseError || !mouse?.seller_id) {
      if(diagnostic)console.warn("NOVÉA checkout readiness: owner listing lookup",{
        variantId,title,code:mouseError?.code??null,hasSeller:!!mouse?.seller_id
      });
      return unavailable("owner_listing");
    }
    const { data: listings, error } = await db.from("products")
      .select("title,status,price").eq("seller_id", mouse.seller_id)
      .eq("title", title).limit(2);
    const acceptedBases = expansionSku ? await expansionStyleRegisteredBases(title) :
      [baby ? baby.retailCents-baby.shippingCents :
       extra ? additionalMinimumPrice(title) : Math.min(...approved
       .filter(v => v.title === title)
       .map(v => v.itemPriceCents))];
    // Recovered styles already pass the current EXACT supplier, U.S. ship,
    // artwork layout, owner-fixed retail and $5 contribution checks.
    // The legacy products.price is the item-only accounting allocation, not
    // the customer shipping-INCLUDED total, and may differ for a preexisting
    // listing. Never reject that valid active title merely for the allocation.
    const registeredCents=Math.round(Number(listings?.[0]?.price)*100);
    const registrationMatches=expansionSku
      ?Number.isSafeInteger(registeredCents)&&registeredCents>=100
      :acceptedBases.includes(registeredCents);
    if (error || listings?.length !== 1 || listings[0].status !== "active" ||
        !registrationMatches) {
      if(diagnostic)console.warn("NOVÉA checkout readiness: product registration",{
        variantId,title,code:error?.code??null,
        matchingRecords:listings?.length??null,
        status:listings?.[0]?.status??null,
        priceMatches:registrationMatches,
      });
      return unavailable("not_registered");
    }

    if(expansionSku){
      return NextResponse.json({available:true,variantId,
        itemPriceCents:expansionSku.itemPriceCents+
          expansionSku.estimatedShippingCents,
        includedBasicUSShipping:true,
        ...(expansionSku.paidShippingCents!==undefined?{paidShippingCents:expansionSku.paidShippingCents}:{}),
        shippingMethod:expansionSku.shippingMethod},{headers});
    }
    if(baby){
      const current=await verifyBabyKidsSupplierSku(variantId);
      return NextResponse.json({available:true,variantId,
        itemPriceCents:roundMerchTotalTo99(current.itemPriceCents,current.estimatedShippingCents),
        includedBasicUSShipping:true,shippingMethod:current.shippingMethod}, {headers});
    }
    // Expanded merchandise variants are allowed only while the CURRENT
    // Printify template, production cost and US shipping still preserve the
    // owner-approved retail price and minimum margin.
    if (extra) {
      const verified = await verifyAdditionalSupplierSku(extra);
      return NextResponse.json({
        available:true,variantId,
        itemPriceCents:roundMerchTotalTo99(verified.itemPriceCents,verified.estimatedShippingCents),
        includedBasicUSShipping:true,shippingMethod:verified.shippingMethod,
      },{headers});
    }
    const caseSku=phoneCaseSku(variantId);
    const finalSku=finalSixSku(variantId);
    const next=nextScreen11Sku(variantId);
    const expansion=expansionSaleSku(variantId);
    const paperGoods=paperGoodsSaleSku(variantId);
    const candle=candleSaleSku(variantId);
    const longSleeve=longSleeveReplacementSkus().find(v=>v.variantId===variantId);
    const youth=youthCompetitorSku(variantId);
    const budget=budgetGarmentSku(variantId);
    if(longSleeve) {
      await verifyLongSleeveReplacementSupplier(longSleeve);
    } else if(youth) {
      await verifyYouthCompetitorSupplier(youth);
    } else if(budget) {
      await verifyBudgetGarment(budget);
    } else if(caseSku) {
      await verifyPhoneCaseSku(caseSku);
    } else if(finalSku) {
      await verifyFinalSixSku(finalSku);
    } else if(next) {
      await verifyNextScreen11Sku(next);
    } else if(expansion) {
      await verifyExpansionSupplierSku(expansion);
    } else if(paperGoods) {
      await verifyPaperGoodsSupplierSku(paperGoods);
    } else if(candle) {
      await verifyCandleSupplierSku(candle);
    } else if(isSpecialtyVariant(variantId)) {
      // A fresh supplier/template cost check is mandatory before showing
      // the new ornaments or mouse pads as purchasable.
      await verifyCurrentSupplierSku(matches[0]);
    }
    return NextResponse.json({
      available: true, variantId,
      itemPriceCents: roundMerchTotalTo99(matches[0].itemPriceCents,matches[0].estimatedShippingCents),
      includedBasicUSShipping:true,shippingMethod:matches[0].shippingMethod,
    }, { headers });
  } catch (error) {
    // Never reveal supplier internals to shoppers, but retain a safe reason
    // for the owner to diagnose withheld variants in Vercel runtime logs.
    console.warn("NOVÉA supplier availability blocked", {
      title, variantId,
      reason: error instanceof Error ? error.message.slice(0, 160) : "Supplier check unavailable"
    });
    // Owner 12/26: a plain reason (no costs or supplier details) so the owner
    // note says WHY an option is withheld.
    const m = error instanceof Error ? error.message : "";
    const why = /print area|variant .*changed/i.test(m) ? "printify_changed_this_option"
      : /exceeded|margin/i.test(m) ? "printify_cost_went_up"
      : /template/i.test(m) ? "printify_price_template_issue"
      : /cannot be verified|cannot verify|configuration|unavailable|HTTP|fetch|timeout|abort/i.test(m) ? "couldnt_reach_printify"
      : "supplier_check_failed";
    return unavailable(why);
  }
}
