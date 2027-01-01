import "server-only";
import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { checkoutTaxCents } from "./stripe-tax";
import { parseMerchType } from "./merch-product-type";
import { LARGE_ARTWORK_LIMIT } from "./artwork-limits";
import { getApprovedMerchSku, getApprovedMerchCatalog } from "./keepsake-approved-merch";
import { paidAdditionalSku, additionalApprovedVariant } from "./additional-approved-merch";
import { notifyPartiesOfNewOrder } from "./owner-order-alert";
import { roundMerchTotalTo99 } from "./merch-pricing";
import { specialtySaleSku, specialtySaleSkus } from "./specialty-sale";
import { expansionSaleSku, expansionSaleSkus } from "./expansion-sale";
import { nextScreen11Sku, nextScreen11Skus } from "./next-screen-11-sale";
import { finalSixSku, finalSixSkus } from "./final-six-sale";
import { phoneCaseSku, phoneCaseSkus } from "./phone-case-sale";
import { paperGoodsSaleSku, paperGoodsSaleSkus } from "./paper-goods-sale";
import { candleSaleSku, candleSaleSkus } from "./candle-sale";
import { resolveBabyKidsVariant } from "./baby-kids-variant-resolver";
import { verifyBabyKidsSupplierSku } from "./baby-kids-supplier-verification";
import { longSleeveReplacementSku, longSleeveReplacementSkus } from "./long-sleeve-replacement-sale";
import { youthCompetitorSku, youthCompetitorSkus } from "./youth-competitor-sale";
import { budgetGarmentSku, budgetGarmentSkus } from "./budget-garment-sale";
import { resolveKeepsakeProduct } from "./baby-kids-product";
import { resolveExpansionSku } from "./novea-expansion-sale";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";
import { cartLinesFromMetadata, cartTotals, cartUnitSuffix, cardFee, welcomeCutForUnit, familyCutForUnit, type CartLine } from "./cart-lines";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const reply = (data: object, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** The same supplier record the single-item webhook uses for a paid variant. */
async function paidSku(line: CartLine): Promise<ApprovedMerchSku | null> {
  const parsed = parseMerchType(line.t);
  if (!parsed || parsed.variantId !== line.v) return null;
  const variantId = parsed.variantId, spot = parsed.spot;
  const matches = [...getApprovedMerchCatalog(), ...specialtySaleSkus(), ...expansionSaleSkus(), ...nextScreen11Skus(),
    ...finalSixSkus(), ...phoneCaseSkus(), ...paperGoodsSaleSkus(), ...candleSaleSkus(), ...longSleeveReplacementSkus(),
    ...youthCompetitorSkus(), ...budgetGarmentSkus()].filter(v => v.variantId === variantId);
  const baby = await resolveBabyKidsVariant(variantId);
  const extra = additionalApprovedVariant(variantId);
  const released = matches.length === 0 && !baby && !extra ? await resolveExpansionSku(variantId, spot).catch(() => null) : null;
  if (spot && !released) return null;
  if (baby) return verifyBabyKidsSupplierSku(variantId).catch(() => null);
  if (matches.length === 1) return longSleeveReplacementSku(variantId) ?? youthCompetitorSku(variantId) ?? budgetGarmentSku(variantId) ??
    phoneCaseSku(variantId) ?? finalSixSku(variantId) ?? nextScreen11Sku(variantId) ?? expansionSaleSku(variantId) ??
    paperGoodsSaleSku(variantId) ?? candleSaleSku(variantId) ?? specialtySaleSku(variantId) ?? getApprovedMerchSku(matches[0].title, variantId);
  if (released) return released;
  if (extra) return paidAdditionalSku(variantId, { merch_title: extra.title, blueprint_id: String(extra.blueprintId),
    provider_id: String(extra.providerId), price_cents: String(line.s), supplier_cost_cents: String(line.m),
    shipping_cents: String(line.i), shipping_method: line.w });
  return null;
}

/** Called only from the signature-verified keepsake webhook for cart sessions
 * (owner 12/25). Verifies the whole payment, then records one order per unit,
 * each exactly like a single-item order. Safe to run again: units already
 * recorded are skipped. */
export async function recordPaidCart(event: Stripe.Event, stripe: Stripe, testMode: boolean) {
  const raw = event.data.object as Stripe.Checkout.Session;
  const session = await stripe.checkout.sessions.retrieve(raw.id, { expand: ["payment_intent.latest_charge"] });
  const meta = session.metadata ?? {};
  const lines = cartLinesFromMetadata(meta);
  if (!lines) return reply({ error: "Cart details are missing or invalid." }, 409);
  if (session.livemode === testMode || session.mode !== "payment" || session.status !== "complete" || session.payment_status !== "paid")
    return reply({ received: true, awaitingPayment: true });
  const payment = typeof session.payment_intent === "object" ? session.payment_intent : null;
  if (!payment || payment.livemode === testMode || payment.status !== "succeeded" ||
      typeof payment.latest_charge !== "object" || !payment.latest_charge)
    return reply({ error: "Live payment confirmation incomplete." }, 409);
  const pmeta = payment.metadata ?? {};
  if (!Object.entries(meta).every(([k, v]) => pmeta[k] === v))
    return reply({ error: "Cart payment details mismatch." }, 409);

  // Totals: the shopper paid exactly the items, minus the first-order cut, plus tax. Shipping $0.
  const { gross, discount, pretax } = cartTotals(lines);
  if (meta.gross_cents !== String(gross) || meta.discount_cents !== String(discount) || meta.pretax_cents !== String(pretax) ||
      (session.total_details?.amount_discount ?? 0) !== discount)
    return reply({ error: "Cart discount does not match checkout." }, 409);
  let tax = 0;
  try { tax = checkoutTaxCents(session, pretax); } catch { return reply({ error: "Cart sales tax amount requires review." }, 409); }
  const charged = pretax + tax;
  if (session.amount_total !== charged || payment.amount_received !== charged || session.currency !== "usd" ||
      payment.currency !== "usd" || (session.shipping_cost?.amount_total ?? 0) !== 0 ||
      meta.order_mode !== (testMode ? "test" : "live") || meta.test_order !== String(testMode) ||
      meta.fulfillment !== "disabled" || meta.design_approved !== "true" || meta.approval_version !== "1" ||
      meta.shipping_policy !== "included-basic-99-v1" || meta.currency !== "usd")
    return reply({ error: "Cart price or order details mismatch." }, 409);
  const charge = payment.latest_charge;
  if (typeof charge === "string" || !charge.paid || !charge.captured || charge.refunded || charge.disputed ||
      charge.amount_refunded !== 0 || charge.amount_captured !== charged || charge.currency !== "usd")
    return reply({ error: "Cart payment charge requires review." }, 409);
  const refunds = await stripe.refunds.list({ payment_intent: payment.id, limit: 100 });
  if (refunds.has_more || refunds.data.some(v => v.status !== "failed" && v.status !== "canceled"))
    return reply({ error: "Cart payment refund requires review." }, 409);
  const disputes = await stripe.disputes.list({ charge: charge.id, limit: 1 });
  if (disputes.data.length) return reply({ error: "Cart charge dispute requires review." }, 409);

  const buyer = meta.buyer_id;
  const approvedAt = Date.parse(meta.design_approved_at ?? "");
  if (!UUID.test(buyer ?? "") || session.client_reference_id !== buyer || !Number.isFinite(approvedAt) ||
      approvedAt > (session.created + 1) * 1000)
    return reply({ error: "Cart design approval requires review." }, 409);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !service) return reply({ error: "Order storage not configured." }, 503);
  const admin = createClient(supabaseUrl, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: mouse, error: mouseError } = await admin.from("products").select("seller_id")
    .eq("id", "7967c4b3-75ce-47a5-b21d-263c6298d794").single();
  if (mouseError || !mouse?.seller_id || meta.seller_id !== mouse.seller_id)
    return reply({ error: "Seller verification failed." }, 503);

  // Every line must still match its approved supplier record and saved artwork.
  type Ready = { line: CartLine; k: number; sku: ApprovedMerchSku; name: string; path: string; width: number; height: number };
  const ready: Ready[] = [];
  for (let k = 0; k < lines.length; k++) {
    const line = lines[k];
    const sku = await paidSku(line);
    if (!sku) return reply({ error: "Cart item " + (k + 1) + " is not an approved product." }, 409);
    const shown = roundMerchTotalTo99(sku.itemPriceCents, sku.estimatedShippingCents);
    if (sku.paidShippingCents !== undefined || line.s !== sku.itemPriceCents || line.i !== sku.estimatedShippingCents ||
        line.c !== shown || line.r !== shown - sku.itemPriceCents - sku.estimatedShippingCents ||
        line.m !== sku.productionCostCents || line.b !== sku.blueprintId || line.o !== sku.providerId || line.w !== sku.shippingMethod)
      return reply({ error: "Cart item " + (k + 1) + " price does not match its approved record." }, 409);
    if (meta.price_plan !== undefined && meta.price_plan !== "family" && meta.price_plan !== "standard")
      return reply({ error: "Cart price plan requires review." }, 409);
    if (line.d !== 0 && line.d !== (meta.price_plan === "family" ? familyCutForUnit(line) : welcomeCutForUnit(line)))
      return reply({ error: "Cart item " + (k + 1) + " discount does not match." }, 409);
    if (line.s + line.r - line.d - line.m - cardFee(line.c - line.d) < (line.d > 0 ? 0 : 500))
      return reply({ error: "Cart item " + (k + 1) + " would not meet the profit rule." }, 409);
    const { data: products, error: productError } = await admin.from("products").select("id,seller_id,title,status")
      .eq("id", line.p).limit(1);
    if (productError || products?.length !== 1 || products[0].seller_id !== mouse.seller_id ||
        products[0].title !== sku.title || products[0].status !== "active")
      return reply({ error: "Cart item " + (k + 1) + " product record requires review." }, 503);
    let config;
    try { config = await resolveKeepsakeProduct(line.t); }
    catch { return reply({ error: "Print setup unavailable for cart item " + (k + 1) + "." }, 503); }
    const path = (testMode ? "test/" : "live/") + line.t + "/" + buyer + "/" + line.a + ".png";
    const { data: art, error: artError } = await admin.storage.from("customer-artwork").download(path);
    if (artError || !art) return reply({ error: "Artwork retrieval failed for cart item " + (k + 1) + "." }, 503);
    const bytes = Buffer.from(await art.arrayBuffer());
    if (bytes.length < 33 || bytes.length > LARGE_ARTWORK_LIMIT ||
        !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
        bytes.toString("ascii", 12, 16) !== "IHDR" || bytes.readUInt32BE(16) !== config.printWidth ||
        bytes.readUInt32BE(20) !== config.printHeight || createHash("sha256").update(bytes).digest("hex") !== line.h)
      return reply({ error: "Print artwork verification failed for cart item " + (k + 1) + "." }, 409);
    ready.push({ line, k, sku, name: config.name, path, width: sku.printWidth, height: sku.printHeight });
  }

  const details = session as unknown as { shipping_details?: { name?: string; address?: Stripe.Address } | null;
    collected_information?: { shipping_details?: { name?: string; address?: Stripe.Address } | null } | null };
  const shipping = details.collected_information?.shipping_details ?? details.shipping_details;
  const address = shipping?.address;
  const email = session.customer_details?.email, phone = session.customer_details?.phone;
  if (!shipping?.name?.trim() || !email?.trim() || !phone?.trim() || !address?.line1?.trim() || !address.city?.trim() ||
      !address.state?.trim() || !address.postal_code?.trim() || address.country !== "US")
    return reply({ error: "Complete US shipping information is required." }, 503);
  const shippingData = { recipient_name: shipping.name, email, phone, address_line1: address.line1,
    address_line2: address.line2 ?? null, city: address.city, state: address.state, postal_code: address.postal_code, country: "US" };

  const recorded: string[] = [];
  let newOrders = 0;
  for (const r of ready) {
    for (let u = 0; u < r.line.q; u++) {
      const suffix = cartUnitSuffix(r.k, u);
      const sessionKey = session.id + suffix, paymentKey = payment.id + suffix;
      const prior = await admin.from("orders").select("id,buyer_id,stripe_payment_intent_id,approved_artwork_hash")
        .eq("stripe_session_id", sessionKey).maybeSingle();
      if (prior.error) return reply({ error: "Order lookup failed." }, 503);
      if (prior.data) {
        if (prior.data.buyer_id !== buyer || prior.data.stripe_payment_intent_id !== paymentKey ||
            prior.data.approved_artwork_hash !== r.line.h)
          return reply({ error: "Existing cart order conflict." }, 409);
        recorded.push(prior.data.id);
        continue;
      }
      // Extra units of the same design get their own copy of the print file,
      // so each order has its own artwork record (same picture, same hash).
      let unitPath = r.path;
      if (u > 0) {
        const h = createHash("sha256").update(sessionKey).digest("hex");
        const copyId = h.slice(0, 8) + "-" + h.slice(8, 12) + "-4" + h.slice(13, 16) + "-a" + h.slice(17, 20) + "-" + h.slice(20, 32);
        unitPath = (testMode ? "test/" : "live/") + r.line.t + "/" + buyer + "/" + copyId + ".png";
        const exists = await admin.storage.from("customer-artwork").download(unitPath);
        if (exists.error || !exists.data) {
          const copied = await admin.storage.from("customer-artwork").copy(r.path, unitPath);
          if (copied.error) return reply({ error: "Could not prepare the print file for an extra unit." }, 503);
        }
      }
      const unitPaid = r.line.c - r.line.d;
      const order = {
        buyer_id: buyer, seller_id: mouse.seller_id, product_id: r.line.p,
        product_name: r.name + " · Basic US shipping included" + (meta.price_plan === "family" ? " · Family price" : ""), product_type: r.line.t, quantity: 1,
        item_price: r.line.s / 100, shipping_amount: (r.line.i + r.line.r - r.line.d) / 100,
        stripe_session_id: sessionKey, stripe_payment_intent_id: paymentKey,
        artwork_path: unitPath, design_approved_at: meta.design_approved_at,
        approved_artwork_hash: r.line.h, approval_version: "1",
        is_test: testMode, printify_blueprint_id: r.sku.blueprintId, printify_provider_id: r.sku.providerId,
        printify_variant_id: r.line.v, currency: "usd", amount_paid_cents: unitPaid,
        print_width: r.width, print_height: r.height,
      };
      const { data: orderId, error: insertError } = await admin.rpc("record_keepsake_order", { p_order: order, p_shipping: shippingData });
      if (insertError?.code === "23505") {
        const saved = await admin.from("orders").select("id,buyer_id,stripe_payment_intent_id").eq("stripe_session_id", sessionKey).maybeSingle();
        if (!saved.error && saved.data && saved.data.buyer_id === buyer && saved.data.stripe_payment_intent_id === paymentKey) {
          recorded.push(saved.data.id);
          continue;
        }
      }
      if (insertError || typeof orderId !== "string") {
        console.error("Cart order recording failed:", insertError?.code ?? "invalid_order_id", insertError?.message ?? "");
        return reply({ error: "Cart payment requires manual order reconciliation." }, 503);
      }
      const method = r.line.w === "economy" ? 4 : 1;
      const saved = await admin.from("orders").update({ printify_shipping_method: method })
        .eq("id", orderId).is("printify_shipping_method", null).select("id").maybeSingle();
      if (saved.error || !saved.data) return reply({ error: "Cart order delivery selection must be reconciled." }, 503);
      recorded.push(orderId);
      newOrders++;
    }
  }
  if (!testMode && newOrders > 0) notifyPartiesOfNewOrder({
    buyerId: buyer, orderId: recorded[0],
    productName: ready.length === 1 && ready[0].line.q === 1 ? ready[0].name : recorded.length + " personalized items",
    amountPaidCents: pretax, customerEmail: email ?? null, isTest: false,
  });
  return reply({ received: true, orderRecorded: true, orderIds: recorded, fulfillmentEnabled: false });
}
