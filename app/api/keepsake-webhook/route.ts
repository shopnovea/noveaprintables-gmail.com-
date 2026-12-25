import { LARGE_ARTWORK_LIMIT } from "../../../lib/artwork-limits";
import { parseMerchType } from "../../../lib/merch-product-type";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

import { KEEPSAKE_PRODUCTS } from "../../../lib/keepsake-config";
import { recordPaidMerchandise } from "../../../lib/merch-webhook";
import { recordPaidCart } from "../../../lib/cart-webhook";
import { notifyPartiesOfNewOrder } from "../../../lib/owner-order-alert";

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status });
}

export async function POST(request: Request) {
  try {

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !supabaseUrl ||
      !serviceKey
    ) {
      return reply(
        { error: "Keepsake webhook is not configured." },
        503
      );
    }

    const signature =
      request.headers.get("stripe-signature");

    if (!signature) {
      return reply(
        { error: "Missing Stripe signature." },
        400
      );
    }

    const rawBody = await request.text();

    // Select the environment by verified signature, not untrusted JSON.
    const environments = [
      { testMode: true, key: process.env.STRIPE_TEST_SECRET_KEY,
        secret: process.env.KEEPSAKE_TEST_WEBHOOK_SECRET },
      { testMode: false, key: process.env.STRIPE_SECRET_KEY,
        secret: process.env.KEEPSAKE_WEBHOOK_SECRET },
      // An older live Stripe destination uses STRIPE_WEBHOOK_SECRET.
      // It must run the same order-recording handler, not merely log payment.
      { testMode: false, key: process.env.STRIPE_SECRET_KEY,
        secret: process.env.STRIPE_WEBHOOK_SECRET },
    ];
    let verified: { event: Stripe.Event; stripe: Stripe; testMode: boolean } | null = null;
    let configured = false;
    for (const env of environments) {
      const key = env.key?.trim();
      if (!key || (env.testMode ? !key.startsWith("sk_test_") : !(key.startsWith("sk_live_") || key.startsWith("rk_live_"))) ||
          !env.secret?.startsWith("whsec_")) continue;
      configured = true;
      const client = new Stripe(key);
      try {
        const candidate = client.webhooks.constructEvent(rawBody, signature, env.secret);
        if (candidate.livemode !== !env.testMode) continue;
        verified = { event: candidate, stripe: client, testMode: env.testMode };
        break;
      } catch { /* Try the other configured signing secret. */ }
    }
    if (!verified) return reply({ error: configured ? "Invalid webhook signature." : "Keepsake webhook is not configured." }, configured ? 400 : 503);
    const { event, stripe, testMode } = verified;

    if (
      event.type !== "checkout.session.completed" &&
      event.type !== "checkout.session.async_payment_succeeded"
    ) {
      return reply({
        received: true,
        ignored: true,
      });
    }

    const eventSession =
      event.data.object as Stripe.Checkout.Session;

    // Cart payments (owner 12/25): several items, recorded one order per unit.
    if (eventSession.metadata?.cart === "1") {
      return await recordPaidCart(event,stripe,testMode);
    }
    if (!!parseMerchType(eventSession.metadata?.product ?? "")) {
      return await recordPaidMerchandise(event,stripe,testMode);
    }

    const requestedProduct = eventSession.metadata?.product || "";
    if (!Object.prototype.hasOwnProperty.call(KEEPSAKE_PRODUCTS, requestedProduct)) {
      return reply({ received: true, ignored: true });
    }
    const productType = requestedProduct as keyof typeof KEEPSAKE_PRODUCTS;
    const config = KEEPSAKE_PRODUCTS[productType];
    const PRODUCT_ID = config.productId;

    const session =
      await stripe.checkout.sessions.retrieve(
        eventSession.id,
        { expand: ["payment_intent.latest_charge"] }
      );

    // The checkout server sets these values; never trust a browser price.
    // Preserve legacy economy sessions without shipping_method metadata.
    const shippingMethod = session.metadata?.shipping_method ?? "economy";
    const shippingCents: number = shippingMethod === "standard" ? 120 : config.shippingCents;
    if ((shippingMethod !== "economy" && shippingMethod !== "standard") ||
        (shippingMethod === "standard" && (productType !== "mouse-pad" || config.shippingCents !== 0)) ||
        (session.shipping_cost?.amount_total ?? 0) !== shippingCents) {
      return reply({ error: "Shipping charge verification failed." }, 400);
    }

    const payment =
      typeof session.payment_intent === "object"
        ? session.payment_intent
        : null;

    if (
      session.payment_status !== "paid" &&
      event.type === "checkout.session.completed"
    ) {
      return reply({
        received: true,
        awaitingPayment: true,
      });
    }

    if (
      !payment ||
      session.livemode !== !testMode ||
      payment.livemode !== !testMode ||
      session.mode !== "payment" ||
      session.status !== "complete" ||
      session.payment_status !== "paid" ||
      payment.status !== "succeeded" ||
      session.amount_total !== config.priceCents * config.quantity + shippingCents ||
      payment.amount_received !== config.priceCents * config.quantity + shippingCents ||
      session.currency !== config.currency ||
      payment.currency !== config.currency
    ) {
      return reply(
        { error: "Payment verification failed." },
        400
      );
    }

    const metadata = session.metadata || {};
    const paymentMetadata = payment.metadata || {};
    if ((paymentMetadata.shipping_method ?? "economy") !== shippingMethod ||
        (shippingMethod === "standard" &&
          (metadata.shipping_cents !== String(shippingCents) ||
           paymentMetadata.shipping_cents !== String(shippingCents)))) {
      return reply({ error: "Shipping metadata verification failed." }, 400);
    }


    const buyerId = metadata.buyer_id || "";
    const artworkId = metadata.artwork_id || "";
    const approvedHash =
      metadata.approved_artwork_hash || "";
    const approvedAt =
      metadata.design_approved_at || "";

    const approvalTime = Date.parse(approvedAt);

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
      !uuidPattern.test(buyerId) ||
      !uuidPattern.test(artworkId) ||
      session.client_reference_id !== buyerId ||
      metadata.design_approved !== "true" ||
      metadata.approval_version !== config.approvalVersion ||
      !/^[0-9a-f]{64}$/.test(approvedHash) ||
      !Number.isFinite(approvalTime) ||
      approvalTime > (session.created + 1) * 1000
    ) {
      return reply(
        { error: "Design approval verification failed." },
        400
      );
    }

    const admin = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: product, error: productError } =
      await admin
        .from("products")
        .select("id,seller_id,title,price,status")
        .eq("id", PRODUCT_ID)
        .single();

    if (
      productError ||
      !product ||
      !product.seller_id
    ) {
      return reply(
        { error: "Product verification failed." },
        503
      );
    }

    const artworkPath =
      `${testMode ? "test" : "live"}/${productType}/${buyerId}/${artworkId}.png`;

    const requiredMetadata = {
      buyer_id: buyerId,
      seller_id: product.seller_id,
      product_id: PRODUCT_ID,
      product: productType,
      blueprint_id: String(config.blueprintId),
      provider_id: String(config.providerId),
      variant_id: String(config.variantId),
      artwork_id: artworkId,
      artwork_bucket: "customer-artwork",
      artwork_path: artworkPath,
      design_approved: "true",
      design_approved_at: approvedAt,
      approved_artwork_hash: approvedHash,
      approval_version: config.approvalVersion,
      test_order: String(testMode),
      fulfillment: "disabled",
    };

    const modeMetadata = {
      order_mode: testMode ? "test" : "live",
      price_cents: String(config.priceCents),
      shipping_cents: String(shippingCents),
      quantity: String(config.quantity),
      currency: config.currency,
    };
    if ((!testMode || Object.keys(modeMetadata).some(key => key in metadata || key in paymentMetadata)) &&
        !Object.entries(modeMetadata).every(([key, value]) => metadata[key] === value && paymentMetadata[key] === value)) {
      return reply({ error: "Order pricing verification failed." }, 400);
    }

    const metadataMatches = Object.entries(
      requiredMetadata
    ).every(
      ([key, value]) =>
        metadata[key] === value &&
        paymentMetadata[key] === value
    );

    if (!metadataMatches) {
      return reply(
        { error: "Order metadata verification failed." },
        400
      );
    }

    const paymentId = payment.id;

    async function findExistingOrder() {
      return admin
        .from("orders")
        .select(
          "id,buyer_id,is_test,stripe_payment_intent_id,artwork_path,design_approved_at,approved_artwork_hash,approval_version"
        )
        .eq("stripe_session_id", session.id)
        .maybeSingle();
    }

    function orderMatches(order: {
      buyer_id: string;
      is_test: boolean;
      stripe_payment_intent_id: string;
      artwork_path: string;
      design_approved_at: string;
      approved_artwork_hash: string;
      approval_version: string;
    }) {
      return (
        order.buyer_id === buyerId &&
        order.is_test === testMode &&
        order.stripe_payment_intent_id === paymentId &&
        order.artwork_path === artworkPath &&
        Date.parse(order.design_approved_at) === approvalTime &&
        order.approved_artwork_hash === approvedHash &&
        order.approval_version === config.approvalVersion
      );
    }

    const existing = await findExistingOrder();

    if (existing.error) {
      throw existing.error;
    }

    if (existing.data) {
      if (!orderMatches(existing.data)) {
        return reply(
          { error: "Existing order conflict." },
          409
        );
      }

      if (!testMode) {
        const saved = await admin.from("order_shipping")
          .select("order_id").eq("order_id", existing.data.id).maybeSingle();
        if (saved.error || !saved.data) {
          return reply({ error: "Existing order requires shipping reconciliation." }, 503);
        }
      }
      return reply({
        received: true,
        alreadyRecorded: true,
        orderId: existing.data.id,
        fulfillmentEnabled: false,
      });
    }

    // Check the current charge before recording a new paid order.
    const charge = payment.latest_charge;
    if (!charge || typeof charge === "string" ||
        charge.livemode !== !testMode || !charge.paid ||
        !charge.captured || charge.refunded || charge.disputed ||
        charge.amount_refunded !== 0 ||
        charge.amount_captured !== session.amount_total ||
        charge.currency !== config.currency) {
      return reply({ error: "Payment requires manual reconciliation." }, 409);
    }
    const refunds = await stripe.refunds.list({ payment_intent: payment.id, limit: 100 });
    if (refunds.has_more || refunds.data.some(refund =>
        refund.status !== "failed" && refund.status !== "canceled")) {
      return reply({ error: "Payment refund requires manual reconciliation." }, 409);
    }
    const disputes = await stripe.disputes.list({ charge: charge.id, limit: 1 });
    if (disputes.data.length > 0) {
      return reply({ error: "Payment dispute requires manual reconciliation." }, 409);
    }

    const artworkResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/authenticated/customer-artwork/${artworkPath}`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: "no-store",
      }
    );

    if (!artworkResponse.ok) {
      return reply(
        { error: "Artwork could not be retrieved." },
        503
      );
    }

    const artwork = Buffer.from(
      await artworkResponse.arrayBuffer()
    );

    const pngSignature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]);

    if (
      artwork.length < 33 ||
      artwork.length > LARGE_ARTWORK_LIMIT ||
      !artwork.subarray(0, 8).equals(pngSignature) ||
      artwork.toString("ascii", 12, 16) !== "IHDR" ||
      artwork.readUInt32BE(16) !== config.printWidth ||
      artwork.readUInt32BE(20) !== config.printHeight
    ) {
      return reply(
        { error: "Invalid print artwork." },
        400
      );
    }

    const verifiedHash = createHash("sha256")
      .update(artwork)
      .digest("hex");

    if (verifiedHash !== approvedHash) {
      return reply(
        { error: "Approved artwork does not match." },
        409
      );
    }

    // Support the shipping fields used by older and newer Stripe API versions.
    const shippingSession = session as unknown as {
      shipping_details?: { name?: string; address?: Stripe.Address } | null;
      collected_information?: {
        shipping_details?: { name?: string; address?: Stripe.Address } | null;
      } | null;
    };
    const shipping = shippingSession.collected_information?.shipping_details
      ?? shippingSession.shipping_details;
    const address = shipping?.address;
    const email = session.customer_details?.email;
    const phone = session.customer_details?.phone;

    if (!shipping?.name?.trim() || !email?.trim() ||
        !address?.line1?.trim() || !address.city?.trim() ||
        !address.state?.trim() || !address.postal_code?.trim() ||
        address.country !== "US" || (!testMode && !phone?.trim())) {
      return reply({ error: "Required shipping information is missing." }, 503);
    }

    const { data: orderId, error: orderError } = await admin.rpc(
      "record_keepsake_order",
      {
        p_order: {
          buyer_id: buyerId,
          seller_id: product.seller_id,
          product_id: PRODUCT_ID,
          product_name: config.name,
          product_type: productType,
          quantity: config.quantity,
          item_price: config.priceCents / 100,
          shipping_amount: shippingCents / 100,
          stripe_session_id: session.id,
          stripe_payment_intent_id: paymentId,
          artwork_path: artworkPath,
          design_approved_at: approvedAt,
          approved_artwork_hash: verifiedHash,
          approval_version: config.approvalVersion,
          is_test: testMode,
          printify_blueprint_id: config.blueprintId,
          printify_provider_id: config.providerId,
          printify_variant_id: config.variantId,
          currency: config.currency,
          amount_paid_cents: session.amount_total,
          print_width: config.printWidth,
          print_height: config.printHeight,
        },
        p_shipping: {
          recipient_name: shipping.name,
          email,
          phone: phone ?? null,
          address_line1: address.line1,
          address_line2: address.line2 ?? null,
          city: address.city,
          state: address.state,
          postal_code: address.postal_code,
          country: address.country,
        },
      }
    );

    if (orderError?.code === "23505") {
      const duplicate = await findExistingOrder();

      if (
        !duplicate.error &&
        duplicate.data &&
        orderMatches(duplicate.data)
      ) {
        if (!testMode) {
          const saved = await admin.from("order_shipping")
            .select("order_id").eq("order_id", duplicate.data.id).maybeSingle();
          if (saved.error || !saved.data) {
            return reply({ error: "Existing order requires shipping reconciliation." }, 503);
          }
        }
        return reply({
          received: true,
          alreadyRecorded: true,
          orderId: duplicate.data.id,
          fulfillmentEnabled: false,
        });
      }
    }

    if (orderError || typeof orderId !== "string") {
      console.error(
        "Keepsake order recording failed:",
        orderError
      );

      return reply(
        { error: "Order recording failed." },
        500
      );
    }

    if (!testMode) notifyPartiesOfNewOrder({
      buyerId,
      orderId,
      productName: config.name,
      amountPaidCents: session.amount_total ?? 0,
      customerEmail: email ?? null,
      isTest: false
    });

    return reply({
      received: true,
      orderRecorded: true,
      orderId,
      designApprovalVerified: true,
      fulfillmentEnabled: false,
    });

  } catch (error) {
    console.error("Keepsake webhook failed:", error);

    return reply(
      { error: "Webhook processing failed." },
      500
    );
  }
}
