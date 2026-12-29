import { checkoutTaxCents, stripeFeesCents } from "./stripe-tax";
import { verifyCartUnit, isCartOrder, stripeBaseId } from "./cart-payment-check";
import { parseMerchType, DUPLEX_SPOT } from "./merch-product-type";
import {resolveKeepsakeProduct} from "./baby-kids-product";
import "server-only";

import { createHash } from "node:crypto";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { LARGE_ARTWORK_LIMIT } from "./artwork-limits";
import { getFulfillmentMode, getKeepsakeProduct, verifyFulfillmentCost } from "./keepsake-config";
import { uploadApprovedArtwork, uploadDuplexSides } from "./printify-artwork";
import { createPersonalizedProduct } from "./printify-products";
import { sendOwnerAlert } from "./owner-alerts";
import { createPrintifyOrder, verifyPrintifyOrderCost, authorizePrintifyProduction, PrintifyCostsPending } from "./printify-orders";

// The owner-only December 5 live-payment verification purchase is NEVER an
// automatic order. Do not delete the associated Stripe/accounting history.
const BLOCKED_ORDER = "d3d33981-90c9-4ac9-bd07-908f1b8bad5a";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Use a broad server-side Supabase client type: runtime validations guard all external side effects.
type DB = any;
type Order = any;
type Shipping = any;
type Progress = { orderId: string; result: string };

// All production charges are initiated only by the scheduled server-side
// workflow, never by unverified browser or Stripe webhook requests.
function ensureEnabled() {
  if (getFulfillmentMode() !== "automatic" ||
      process.env.NOVEA_PRINTIFY_MANUAL_APPROVAL_CONFIRMED !== "true") {
    throw new Error("Automatic fulfillment is not enabled or Printify manual approval was not confirmed.");
  }
}

async function validatePaidOrder(order: Order, shipping: Shipping) {
  if (!UUID.test(order.id) || order.id.toLowerCase() === BLOCKED_ORDER ||
      !UUID.test(order.buyer_id) || order.is_test !== false ||
      order.status !== "paid" || !order.stripe_session_id ||
      !order.stripe_payment_intent_id ||
      !Number.isSafeInteger(order.amount_paid_cents) || order.amount_paid_cents <= 0 ||
      !order.design_approved_at || !order.approved_artwork_hash ||
      !/^[0-9a-f]{64}$/.test(order.approved_artwork_hash) ||
      !order.approval_version ||
      !["not_submitted", "created"].includes(order.fulfillment_status)) {
    throw new Error("Paid order requires review.");
  }
  if ((order.product_type !== "mouse-pad" && !parseMerchType(order.product_type))) {
    throw new Error("Unsupported product for automatic fulfillment.");
  }
  const product = await resolveKeepsakeProduct(order.product_type);
  if (product.enabled !== true ||
      order.printify_blueprint_id !== product.blueprintId ||
      order.printify_provider_id !== product.providerId ||
      order.printify_variant_id !== product.variantId ||
      order.quantity !== product.quantity ||
      order.print_width !== product.printWidth ||
      order.print_height !== product.printHeight ||
      order.approval_version !== product.approvalVersion ||
      order.item_price !== product.priceCents / 100 ||
      order.currency !== product.currency ||
      !Number.isSafeInteger(Math.round(Number(order.shipping_amount) * 100)) ||
      Math.round((Number(order.item_price) + Number(order.shipping_amount)) * 100) !== order.amount_paid_cents) {
    throw new Error("Product, pricing, or shipping total differs from paid checkout.");
  }
  const pathPrefix = `live/${order.product_type}/${order.buyer_id}/`;
  const artworkId = typeof order.artwork_path === "string"
    ? (order.artwork_path.endsWith(".png") ? order.artwork_path.slice(pathPrefix.length, -4) : "") : "";
  if (!order.artwork_path?.startsWith(pathPrefix) ||
      !UUID.test(artworkId) ||
      order.artwork_path !== pathPrefix + artworkId + ".png") {
    throw new Error("Approved artwork path is invalid.");
  }
  if (!shipping || shipping.country !== "US" ||
      ![shipping.recipient_name, shipping.email, shipping.address_line1,
        shipping.city, shipping.state, shipping.postal_code].every(
        v => typeof v === "string" && v.trim().length > 0)) {
    throw new Error("Shipping address requires review.");
  }
  if (order.product_type.startsWith("merch-") &&
      ![1, 2, 3, 4].includes(order.printify_shipping_method)) {
    throw new Error("Customer-selected shipping speed is missing.");
  }
}

async function approvedFile(db: DB, order: Order): Promise<Buffer> {
  const file = await db.storage.from("customer-artwork").download(order.artwork_path);
  if (file.error || !file.data) throw new Error("Approved artwork is unavailable.");
  const bytes = Buffer.from(await file.data.arrayBuffer());
  if (bytes.length < 33 || bytes.length > LARGE_ARTWORK_LIMIT ||
      !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
      bytes.toString("ascii", 12, 16) !== "IHDR" ||
      bytes.readUInt32BE(16) !== order.print_width ||
      bytes.readUInt32BE(20) !== order.print_height ||
      createHash("sha256").update(bytes).digest("hex") !== order.approved_artwork_hash) {
    throw new Error("Artwork does not match the approved print file.");
  }
  return bytes;
}

async function verifyCapturedPayment(order: Order): Promise<number> {
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (!(key.startsWith("sk_live_") || key.startsWith("rk_live_"))) {
    throw new Error("Live Stripe verification is not configured.");
  }
  const stripe = new Stripe(key);
  // Cart orders (owner 12/25) keep "#line.unit" after the Stripe ids.
  const cart = isCartOrder(order);
  const [session, payment] = await Promise.all([
    stripe.checkout.sessions.retrieve(stripeBaseId(order.stripe_session_id)),
    stripe.paymentIntents.retrieve(stripeBaseId(order.stripe_payment_intent_id), {
      expand: ["latest_charge"],
    }),
  ]);
  const charge = payment.latest_charge;
  const sessionPaymentId = typeof session.payment_intent === "string"
    ? session.payment_intent : session.payment_intent?.id;
  if (cart) {
    if (!session.livemode || session.mode !== "payment" || session.status !== "complete" ||
        session.payment_status !== "paid" || sessionPaymentId !== payment.id ||
        session.client_reference_id !== order.buyer_id || session.metadata?.cart !== "1" ||
        session.metadata?.buyer_id !== order.buyer_id || session.metadata?.design_approved !== "true" ||
        session.metadata?.test_order !== "false" || session.metadata?.order_mode !== "live" ||
        session.currency !== order.currency || !payment.livemode || payment.status !== "succeeded" ||
        payment.currency !== order.currency || !charge || typeof charge === "string" ||
        !charge.paid || !charge.captured || charge.refunded || charge.amount_refunded > 0 || charge.disputed) {
      throw new Error("Captured live Stripe payment cannot be verified.");
    }
    const taxShare = verifyCartUnit(order, session, payment);
    const [refunds, disputes] = await Promise.all([
      stripe.refunds.list({ payment_intent: payment.id, limit: 100 }),
      stripe.disputes.list({ charge: charge.id, limit: 1 }),
    ]);
    if (refunds.has_more || refunds.data.some(refund => refund.status !== "failed" && refund.status !== "canceled") ||
        disputes.data.length > 0) {
      throw new Error("Payment has a refund or dispute.");
    }
    return taxShare;
  }
  if (!session.livemode || session.mode !== "payment" ||
      session.status !== "complete" || session.payment_status !== "paid" ||
      sessionPaymentId !== payment.id ||
      session.client_reference_id !== order.buyer_id ||
      session.metadata?.buyer_id !== order.buyer_id ||
      session.metadata?.product !== order.product_type ||
      session.metadata?.approved_artwork_hash !== order.approved_artwork_hash ||
      session.metadata?.design_approved !== "true" ||
      session.metadata?.test_order !== "false" ||
      session.metadata?.order_mode !== "live" ||
      session.amount_total !== order.amount_paid_cents + checkoutTaxCents(session, order.amount_paid_cents) ||
      session.currency !== order.currency ||
      !payment.livemode || payment.status !== "succeeded" ||
      payment.amount_received !== order.amount_paid_cents + checkoutTaxCents(session, order.amount_paid_cents) ||
      payment.currency !== order.currency ||
      payment.metadata?.approved_artwork_hash !== order.approved_artwork_hash ||
      !charge || typeof charge === "string" ||
      !charge.paid || !charge.captured || charge.refunded ||
      charge.amount_refunded > 0 || charge.disputed) {
    throw new Error("Captured live Stripe payment cannot be verified.");
  }
  const [refunds, disputes] = await Promise.all([
    stripe.refunds.list({ payment_intent: payment.id, limit: 100 }),
    stripe.disputes.list({ charge: charge.id, limit: 1 }),
  ]);
  if (refunds.has_more || refunds.data.some(refund =>
        refund.status !== "failed" && refund.status !== "canceled") ||
      disputes.data.length > 0) {
    throw new Error("Payment has a refund or dispute.");
  }
  return checkoutTaxCents(session, order.amount_paid_cents);
}

async function reload(db: DB, id: string): Promise<Order> {
  const row = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (row.error || !row.data) throw new Error("Order could not be reloaded.");
  return row.data;
}

async function hold(db: DB, order: Order, reason: string): Promise<Progress> {
  // A review hold must NEVER automatically retry a possibly submitted order.
  await db.from("orders").update({
    fulfillment_status: "review_required",
    fulfillment_error: reason.slice(0, 250),
    updated_at: new Date().toISOString(),
  }).eq("id", order.id).in("fulfillment_status", ["not_submitted", "created"]);
  await alertHold(order, reason);
  return { orderId: order.id, result: "review_required" };
}
/** Tell the owner right away about ANY held order (owner 12/26); one email
 * per order and reason. */
async function alertHold(order: Order, reason: string) {
  try {
    const ref = "#" + String(order.id).slice(0, 8).toUpperCase();
    const finish = /Printify was still adding tax|Finish Printify order/.test(reason)
      ? "\n\nTo fix: open your admin page, find this order and tap \"Finish Printify order\" (or approve it in Printify, not both)." : "";
    await sendOwnerAlert("NOVÉA: order " + ref + " is on hold for you",
      "Automatic fulfillment paused order " + ref + " (" + String(order.product_name ?? "merchandise") + ").\n\n" +
      "Reason: " + reason + finish + "\n\nOpen your admin page (Orders) to review it. Nothing new was sent to production.",
      "order-hold-" + order.id + "-" + reason.length);
  } catch { /* the hold itself is what matters */ }
}

async function claim(db: DB, fn: string, id: string): Promise<boolean> {
  const result = await db.rpc(fn, { p_order_id: id });
  if (result.error) throw new Error("Order claim unavailable.");
  return result.data === true;
}

function supplierCostAllowed(order: Order, costs: {
  productionCostCents:number; shippingCostCents:number; taxCents:number; totalCostCents:number;
}, customerTaxCents: number) {
  if (order.product_type === "mouse-pad") {
    verifyFulfillmentCost(order.product_type,
      costs.productionCostCents, costs.shippingCostCents, costs.taxCents);
  } else {
    // Owner decision (12/16): never at a loss; tax may reduce the $5 target.
    // Card fee is on the whole charge (with sales tax), plus Stripe Tax's
    // 0.5% when tax was collected. The sales tax itself is not NOVÉA's money.
    const fee = stripeFeesCents(order.amount_paid_cents, customerTaxCents);
    if (order.amount_paid_cents - costs.totalCostCents - fee < 0) {
      throw new Error("Supplier total would make this order lose money.");
    }
  }
}

export async function processAutomaticOrder(db: DB, orderId: string): Promise<Progress> {
  ensureEnabled();
  let order = await reload(db, orderId);
  if (order.id.toLowerCase() === BLOCKED_ORDER || order.is_test !== false ||
      !["not_submitted", "created"].includes(order.fulfillment_status)) {
    return { orderId, result: "excluded_or_not_pending" };
  }
  const shippingResult = await db.from("order_shipping")
    .select("*").eq("order_id", orderId).maybeSingle();
  const shipping = shippingResult.data;
  let customerTaxCents = 0;
  try {
    if (shippingResult.error) throw new Error("Shipping record lookup failed.");
    await validatePaidOrder(order, shipping);
    await approvedFile(db, order);
    customerTaxCents = await verifyCapturedPayment(order);
  } catch (error) {
    console.warn("NOVÉA automatic order validation held:", orderId,
      error instanceof Error ? error.message : "invalid order");
    return hold(db, order, "Order validation requires owner review before Printify production.");
  }

  // 1. The customer approval is recorded at checkout. Record the automatic
  // owner-side eligibility decision only after independently verifying the
  // payment, immutable artwork hash, priced product, and shipping details.
  if (order.fulfillment_status === "not_submitted" && !order.fulfillment_approved_at) {
    const now = new Date().toISOString();
    const approval = await db.from("orders").update({
      fulfillment_approved_at: now, updated_at: now,
    }).eq("id", order.id).eq("status", "paid").eq("is_test", false)
      .eq("fulfillment_status", "not_submitted")
      .is("fulfillment_approved_at", null).is("printify_order_id", null)
      .select("id").maybeSingle();
    if (approval.error || !approval.data) return { orderId, result: "claimed_elsewhere" };
    order = await reload(db, orderId);
  }

  // 2. Transfer hash-checked artwork. Existing DB claim functions guarantee
  // that only one worker can begin any non-idempotent Printify API call.
  if (order.fulfillment_status === "not_submitted") {
    if (order.artwork_transfer_status === "not_uploaded" && !order.printify_artwork_id) {
      if (!await claim(db, "claim_artwork_transfer", orderId))
        return { orderId, result: "artwork_claimed_elsewhere" };
      let uploadedId: string | null = null;
      try {
        const bytes = await approvedFile(db, order);
        const uploaded = await uploadApprovedArtwork(orderId, bytes,
          order.approved_artwork_hash, order.print_width, order.print_height);
        uploadedId = uploaded.id;
        const now = new Date().toISOString();
        const result = await db.from("orders").update({
          printify_artwork_id: uploadedId,
          artwork_transfer_status: "uploaded",
          artwork_transferred_at: now,
          artwork_transfer_error: null,
          updated_at: now,
        }).eq("id", orderId).eq("artwork_transfer_status", "uploading")
          .select("id").maybeSingle();
        if (result.error || !result.data) throw new Error("Artwork transfer reconciliation failed.");
      } catch {
        await db.from("orders").update({
          ...(uploadedId ? { printify_artwork_id: uploadedId } : {}),
          artwork_transfer_status: "review_required",
          artwork_transfer_error: "Automatic artwork upload needs reconciliation.",
          fulfillment_status: "review_required",
          fulfillment_error: "Artwork transfer needs owner review before a retry.",
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("artwork_transfer_status", "uploading");
        await alertHold(order, "Artwork transfer to Printify needs review.");
        return { orderId, result: "artwork_review_required" };
      }
      order = await reload(db, orderId);
    }
    if (order.artwork_transfer_status !== "uploaded" || !order.printify_artwork_id) {
      return hold(db, order, "Artwork transfer is not verified.");
    }

    // 3. Create a unique hidden Printify product linked to the approved art.
    if (order.product_creation_status === "not_created" && !order.printify_product_id) {
      if (!await claim(db, "claim_product_creation", orderId))
        return { orderId, result: "product_claimed_elsewhere" };
      let createdId: string | null = null;
      try {
        const reserved = await reload(db, orderId);
        if (reserved.product_creation_status !== "creating" ||
            reserved.printify_order_id || reserved.printify_product_id ||
            reserved.printify_artwork_id !== order.printify_artwork_id ||
            reserved.approved_artwork_hash !== order.approved_artwork_hash) {
          throw new Error("Product reservation mismatch.");
        }
        // Front & back cards (owner 12/29): send each side as its own picture.
        const duplexSides = parseMerchType(order.product_type)?.spot === DUPLEX_SPOT
          ? await uploadDuplexSides(orderId, await approvedFile(db, order), order.approved_artwork_hash, order.print_width, order.print_height)
          : undefined;
        const product = await createPersonalizedProduct({
          orderId, productType: order.product_type,
          artworkId: order.printify_artwork_id,
          ...(duplexSides ? { duplexSides } : {}),
        });
        createdId = product.id;
        const now = new Date().toISOString();
        const saved = await db.from("orders").update({
          printify_product_id: createdId,
          product_creation_status: "created",
          product_creation_error: null,
          updated_at: now,
        }).eq("id", orderId).eq("product_creation_status", "creating")
          .select("id").maybeSingle();
        if (saved.error || !saved.data) throw new Error("Product recording failed.");
      } catch {
        await db.from("orders").update({
          ...(createdId ? { printify_product_id: createdId } : {}),
          product_creation_status: "review_required",
          product_creation_error: "Reconcile personalized product in Printify.",
          fulfillment_status: "review_required",
          fulfillment_error: "Personalized product creation needs owner review.",
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("product_creation_status", "creating");
        await alertHold(order, "Making the personalized Printify product needs review.");
        return { orderId, result: "product_review_required" };
      }
      order = await reload(db, orderId);
    }
    if (order.product_creation_status !== "created" || !order.printify_product_id) {
      return hold(db, order, "Personalized Printify product is not verified.");
    }

    // 4. Create exactly one supplier order. Once the external API is called,
    // any ambiguous response is held for review instead of blindly retried.
    if (!order.printify_order_id) {
      if (!await claim(db, "claim_keepsake_order", orderId))
        return { orderId, result: "order_claimed_elsewhere" };
      let printifyOrderId: string | null = null;
      let quote: { printify_shipping_method:number;
        printify_production_cost_cents:number; printify_shipping_cost_cents:number } | null = null;
      try {
        const reserved = await reload(db, orderId);
        if (reserved.fulfillment_status !== "processing" ||
            reserved.printify_product_id !== order.printify_product_id ||
            reserved.printify_artwork_id !== order.printify_artwork_id ||
            reserved.approved_artwork_hash !== order.approved_artwork_hash ||
            reserved.printify_order_id) throw new Error("Supplier order reservation mismatch.");

        const created = await createPrintifyOrder(reserved, shipping);
        printifyOrderId = created.id;
        quote = {
          printify_shipping_method: created.shippingMethod,
          printify_production_cost_cents: created.productionCostCents,
          printify_shipping_cost_cents: created.shippingCostCents,
        };
        const saved = await db.from("orders").update({
          printify_order_id: printifyOrderId, ...quote,
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("fulfillment_status", "processing")
          .select("*").maybeSingle();
        if (saved.error || !saved.data) throw new Error("Supplier order reconciliation failed.");

        let verified;
        try {
          // Owner 12/26: Printify adds tax a little after the order is made.
          // Ask again a few times before treating it as "still pending".
          for (let attempt = 0; ; attempt++) {
            try { verified = await verifyPrintifyOrderCost(saved.data); break; }
            catch (e) {
              if (!(e instanceof PrintifyCostsPending) || attempt >= 2) throw e;
              await new Promise(r => setTimeout(r, 6000));
            }
          }
        } catch (error) {
          if (!(error instanceof PrintifyCostsPending)) throw error;
          // The supplier order exists; Printify is still adding tax. Record it
          // and finish on a later run instead of holding it for the owner.
          const waiting = await db.from("orders").update({
            fulfillment_status: "created", fulfillment_error: null,
            updated_at: new Date().toISOString(),
          }).eq("id", orderId).eq("fulfillment_status", "processing")
            .eq("printify_order_id", printifyOrderId)
            .select("id").maybeSingle();
          if (waiting.error || !waiting.data) throw new Error("Printify was still adding tax. In a few minutes, tap \"Finish Printify order\" on the admin page.");
          return { orderId, result: "waiting_for_printify_costs" };
        }
        supplierCostAllowed(saved.data, verified, customerTaxCents);
        const completed = await db.from("orders").update({
          fulfillment_status: "created", fulfillment_error: null,
          printify_shipping_method: verified.shippingMethod,
          printify_production_cost_cents: verified.productionCostCents,
          printify_shipping_cost_cents: verified.shippingCostCents,
          printify_tax_cents: verified.taxCents,
          printify_total_cost_cents: verified.totalCostCents,
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("fulfillment_status", "processing")
          .eq("printify_order_id", printifyOrderId)
          .select("id").maybeSingle();
        if (completed.error || !completed.data) throw new Error("Supplier costs could not be recorded.");
      } catch (failure) {
        await db.from("orders").update({
          ...(printifyOrderId ? { printify_order_id: printifyOrderId } : {}),
          ...(quote || {}),
          fulfillment_status: "review_required",
          fulfillment_error: "Printify order or final supplier cost requires review. Never recreate without reconciliation." +
            (failure instanceof Error && failure.message ? " Reason: " + failure.message.slice(0, 200) : ""),
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("fulfillment_status", "processing");
        await alertHold(order, "Printify order or final supplier cost requires review." + (failure instanceof Error && failure.message ? " Reason: " + failure.message.slice(0, 200) : ""));
        return { orderId, result: "supplier_review_required" };
      }
      order = await reload(db, orderId);
    } else {
      return hold(db, order, "Supplier order exists but its creation was not completed safely.");
    }
  }

  // 5. Before the irreversible supplier charge, reverify the paid Stripe
  // charge and saved artwork, plus the final supplier tax/shipping cost.
  if (order.fulfillment_status === "created" && !order.production_authorized_at) {
    try {
      await validatePaidOrder(order, shipping);
      await approvedFile(db, order);
      customerTaxCents = await verifyCapturedPayment(order);
      if (order.product_creation_status !== "created" ||
          order.artwork_transfer_status !== "uploaded" ||
          !order.printify_order_id || order.printify_external_id !== order.id ||
          !order.printify_product_id || !order.printify_artwork_id ||
          !order.fulfillment_approved_at) {
        throw new Error("Supplier order cannot be approved.");
      }
      let costs;
      try {
        costs = await verifyPrintifyOrderCost(order);
      } catch (error) {
        if (error instanceof PrintifyCostsPending) return { orderId, result: "waiting_for_printify_costs" };
        throw error;
      }
      supplierCostAllowed(order, costs, customerTaxCents);
      if (order.printify_total_cost_cents === null || order.printify_total_cost_cents === undefined) {
        // First time Printify's final cost (with tax) is known: record it.
        const recorded = await db.from("orders").update({
          printify_shipping_method: costs.shippingMethod,
          printify_production_cost_cents: costs.productionCostCents,
          printify_shipping_cost_cents: costs.shippingCostCents,
          printify_tax_cents: costs.taxCents,
          printify_total_cost_cents: costs.totalCostCents,
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("fulfillment_status", "created")
          .is("printify_total_cost_cents", null).select("*").maybeSingle();
        if (recorded.error || !recorded.data) throw new Error("Supplier costs could not be recorded.");
        order = recorded.data;
      }
      if (order.printify_total_cost_cents !== costs.totalCostCents ||
          order.printify_production_cost_cents !== costs.productionCostCents ||
          order.printify_shipping_cost_cents !== costs.shippingCostCents ||
          order.printify_tax_cents !== costs.taxCents ||
          order.printify_shipping_method !== costs.shippingMethod) {
        throw new Error("Printify costs changed after verification.");
      }
    } catch (failure) {
      return hold(db, order, "Final Stripe, artwork, supplier, or cost verification requires owner review." +
        (failure instanceof Error && failure.message ? " Reason: " + failure.message.slice(0, 200) : ""));
    }

    if (!await claim(db, "claim_production_authorization", orderId)) {
      return { orderId, result: "production_claimed_elsewhere" };
    }
    try {
      const reserved = await reload(db, orderId);
      if (reserved.fulfillment_status !== "authorizing" ||
          reserved.approved_artwork_hash !== order.approved_artwork_hash ||
          reserved.stripe_payment_intent_id !== order.stripe_payment_intent_id ||
          reserved.printify_order_id !== order.printify_order_id ||
          reserved.printify_total_cost_cents !== order.printify_total_cost_cents) {
        throw new Error("Production reservation changed.");
      }
      // This POST may charge the NOVÉA owner's Printify payment method.
      // If it times out or reports an error, NEVER retry automatically.
      await authorizePrintifyProduction(reserved);
      const now = new Date().toISOString();
      const submitted = await db.from("orders").update({
        fulfillment_status: "submitted",
        production_authorized_at: now,
        fulfillment_submitted_at: now,
        fulfillment_error: null,
        updated_at: now,
      }).eq("id", orderId).eq("fulfillment_status", "authorizing")
        .select("id").maybeSingle();
      if (submitted.error || !submitted.data) throw new Error("Production submission reconciliation failed.");
      return { orderId, result: "submitted_to_printify" };
    } catch {
      await db.from("orders").update({
        fulfillment_status: "review_required",
        fulfillment_error: "Production submission may have reached Printify. Check Printify before any retry.",
        updated_at: new Date().toISOString(),
      }).eq("id", orderId).eq("fulfillment_status", "authorizing");
      await alertHold(order, "Sending to production may have reached Printify. Check the order in Printify before doing anything.");
      return { orderId, result: "production_review_required" };
    }
  }
  return { orderId, result: "already_processed_or_held" };
}

/** Owner 12/26: finish an order that was held right after its Printify order
 * was made (Printify was still adding tax). Read-only checks first: paid live
 * Stripe charge, saved artwork, and Printify's final cost. Then it records the
 * cost and puts the order back in line; the 15-minute job sends it to
 * production with all its usual checks. Never creates a new Printify order. */
export async function finishHeldPrintifyOrder(db: DB, orderId: string): Promise<{ ok: boolean; message: string }> {
  ensureEnabled();
  const order = await reload(db, orderId);
  if (order.id.toLowerCase() === BLOCKED_ORDER || order.is_test !== false || order.status !== "paid" ||
      order.fulfillment_status !== "review_required" || !order.printify_order_id ||
      order.printify_external_id !== order.id || order.production_authorized_at || order.fulfillment_submitted_at ||
      order.artwork_transfer_status !== "uploaded" || !order.printify_artwork_id ||
      order.product_creation_status !== "created" || !order.printify_product_id || !order.fulfillment_approved_at)
    return { ok: false, message: "This order can't be finished this way. Check it in Printify." };
  await approvedFile(db, order);
  const customerTaxCents = await verifyCapturedPayment(order);
  let costs;
  try { costs = await verifyPrintifyOrderCost(order); }
  catch (e) {
    if (e instanceof PrintifyCostsPending) return { ok: false, message: "Printify is still adding tax. Try again in a few minutes." };
    throw e;
  }
  supplierCostAllowed(order, costs, customerTaxCents);
  const done = await db.from("orders").update({
    fulfillment_status: "created", fulfillment_error: null,
    printify_shipping_method: costs.shippingMethod,
    printify_production_cost_cents: costs.productionCostCents,
    printify_shipping_cost_cents: costs.shippingCostCents,
    printify_tax_cents: costs.taxCents,
    printify_total_cost_cents: costs.totalCostCents,
    updated_at: new Date().toISOString(),
  }).eq("id", orderId).eq("fulfillment_status", "review_required")
    .eq("printify_order_id", order.printify_order_id).is("production_authorized_at", null)
    .select("id").maybeSingle();
  if (done.error || !done.data) return { ok: false, message: "Couldn't update the order. Nothing was sent. Try again." };
  return { ok: true, message: "Done. Printify's cost checks out. The order goes to production on the next automatic run (within 15 minutes)." };
}
