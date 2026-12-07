import { LARGE_ARTWORK_LIMIT } from "../../../lib/artwork-limits";

import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { KEEPSAKE_PRODUCTS } from "../../../lib/keepsake-config";

const productType = "mouse-pad";
const config = KEEPSAKE_PRODUCTS[productType];
const PRODUCT_ID = config.productId;

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (
      !supabaseUrl ||
      !anonKey ||
      !serviceKey
    ) {
      return reply(
        { error: "Order verification is not configured." },
        503
      );
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply(
        { error: "Please sign in to verify your order." },
        401
      );
    }

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(
      authorization.slice(7).trim()
    );

    if (authError || !user) {
      return reply(
        { error: "Please sign in again." },
        401
      );
    }

    if (
      !user.email_confirmed_at || !user.email
    ) {
      return reply(
        { error: "Keepsake ordering is not available yet." },
        403
      );
    }

    const body = await request.json().catch(() => null);

    const sessionId =
      typeof body?.sessionId === "string"
        ? body.sessionId.trim()
        : "";

    if (
      !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId) ||
      sessionId.length > 255
    ) {
      return reply(
        { error: "Invalid checkout session." },
        400
      );
    }

    // Verify existing payments independently of the new-order switch.
    const testMode = sessionId.startsWith("cs_test_");
    if (testMode && (!ownerEmail || user.email?.trim().toLowerCase() !== ownerEmail)) {
      return reply({ error: "Test verification is restricted." }, 403);
    }
    const secretKey = testMode
      ? process.env.STRIPE_TEST_SECRET_KEY?.trim()
      : process.env.STRIPE_SECRET_KEY?.trim();
    if (!secretKey || (testMode ? !secretKey.startsWith("sk_test_") : !(secretKey.startsWith("sk_live_") || secretKey.startsWith("rk_live_")))) {
      return reply({ error: "Payment verification is not configured." }, 503);
    }
    const stripe = new Stripe(secretKey);

    const session =
      await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent.latest_charge"],
      });

    const shippingMethod = session.metadata?.shipping_method ?? "economy";
    const shippingCents = shippingMethod === "standard" ? 120 : config.shippingCents;
    if ((shippingMethod !== "economy" && shippingMethod !== "standard") ||
        (shippingMethod === "standard" && config.shippingCents !== 0) ||
        (session.shipping_cost?.amount_total ?? 0) !== shippingCents) {
      return reply({ error: "Shipping charge verification failed." }, 400);
    }

    const payment =
      typeof session.payment_intent === "object"
        ? session.payment_intent
        : null;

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
        { error: "Payment could not be verified." },
        400
      );
    }

    const metadata = session.metadata || {};
    const paymentMetadata = payment.metadata || {};

    if ((paymentMetadata.shipping_method ?? "economy") !== shippingMethod ||
        (shippingMethod === "standard" && (metadata.shipping_cents !== String(shippingCents) || paymentMetadata.shipping_cents !== String(shippingCents)))) {
      return reply({ error: "Shipping metadata verification failed." }, 400);
    }

    if (
      session.client_reference_id !== user.id ||
      metadata.buyer_id !== user.id ||
      paymentMetadata.buyer_id !== user.id
    ) {
      return reply(
        { error: "This order does not belong to your account." },
        403
      );
    }

    const artworkId = metadata.artwork_id || "";

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        artworkId
      )
    ) {
      return reply(
        { error: "Invalid artwork identifier." },
        400
      );
    }

    const approvedHash =
      metadata.approved_artwork_hash || "";

    const approvedAt =
      metadata.design_approved_at || "";

    const approvalVersion =
      metadata.approval_version || "";

    const approvalTime = Date.parse(approvedAt);

    if (
      metadata.design_approved !== "true" ||
      approvalVersion !== config.approvalVersion ||
      !/^[0-9a-f]{64}$/.test(approvedHash) ||
      !Number.isFinite(approvalTime) ||
      approvalTime > (session.created + 1) * 1000
    ) {
      return reply(
        { error: "Design approval could not be verified." },
        400
      );
    }

    const artworkPath =
      `${testMode ? "test" : "live"}/${productType}/${user.id}/${artworkId}.png`;

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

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
        { error: "Product could not be verified." },
        503
      );
    }

    const requiredMetadata = {
      buyer_id: user.id,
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
      approval_version: approvalVersion,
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
      return reply({ error: "Order pricing information could not be verified." }, 400);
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
        { error: "Order approval information could not be verified." },
        400
      );
    }

    async function findExistingOrder() {
      return admin
        .from("orders")
        .select(
          "id,buyer_id,is_test,stripe_payment_intent_id,artwork_path,design_approved_at,approved_artwork_hash,approval_version"
        )
        .eq("stripe_session_id", sessionId)
        .maybeSingle();
    }

    function existingOrderMatches(order: {
      buyer_id: string;
      is_test: boolean;
      stripe_payment_intent_id: string;
      artwork_path: string;
      design_approved_at: string;
      approved_artwork_hash: string;
      approval_version: string;
    }) {
      return (
        order.buyer_id === user!.id &&
        order.is_test === testMode &&
        order.stripe_payment_intent_id === payment!.id &&
        order.artwork_path === artworkPath &&
        Date.parse(order.design_approved_at) === approvalTime &&
        order.approved_artwork_hash === approvedHash &&
        order.approval_version === approvalVersion
      );
    }

    const existing = await findExistingOrder();

    if (existing.error) {
      throw existing.error;
    }

    if (existing.data) {
      if (!existingOrderMatches(existing.data)) {
        return reply(
          { error: "Order verification conflict." },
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
        success: true,
        testMode,
        paymentVerified: true,
        designApprovalVerified: true,
        orderRecorded: true,
        alreadyRecorded: true,
        orderId: existing.data.id,
        fulfillmentEnabled: false,
      });
    }

    const charge = payment.latest_charge;
    if (!charge || typeof charge === "string" || charge.livemode !== !testMode ||
        !charge.paid || !charge.captured || charge.refunded || charge.disputed ||
        charge.amount_refunded !== 0 || charge.amount_captured !== session.amount_total ||
        charge.currency !== config.currency) {
      return reply({ error: "Payment requires manual reconciliation." }, 409);
    }
    const refunds = await stripe.refunds.list({ payment_intent: payment.id, limit: 100 });
    if (refunds.has_more || refunds.data.some(refund => refund.status !== "failed" && refund.status !== "canceled")) {
      return reply({ error: "Payment refund requires manual reconciliation." }, 409);
    }
    const disputes = await stripe.disputes.list({ charge: charge.id, limit: 1 });
    if (disputes.data.length > 0) {
      return reply({ error: "Payment dispute requires manual reconciliation." }, 409);
    }

    const artworkResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/authenticated/customer-artwork/${artworkPath}`,
      {
        method: "GET",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: "no-store",
      }
    );

    if (!artworkResponse.ok) {
      return reply(
        { error: "Saved artwork could not be found." },
        400
      );
    }

    const artwork = Buffer.from(
      await artworkResponse.arrayBuffer()
    );

    const signature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10,
    ]);

    const artworkValid =
      artwork.length >= 33 &&
      artwork.length <= LARGE_ARTWORK_LIMIT &&
      artwork.subarray(0, 8).equals(signature) &&
      artwork.toString("ascii", 12, 16) === "IHDR" &&
      artwork.readUInt32BE(16) === config.printWidth &&
      artwork.readUInt32BE(20) === config.printHeight;

    if (!artworkValid) {
      return reply(
        { error: "Print artwork failed validation." },
        400
      );
    }

    const verifiedHash = createHash("sha256")
      .update(artwork)
      .digest("hex");

    if (verifiedHash !== approvedHash) {
      return reply(
        { error: "Saved artwork does not match the approved design." },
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
          buyer_id: user.id,
          seller_id: product.seller_id,
          product_id: PRODUCT_ID,
          product_name: config.name,
          product_type: productType,
          quantity: config.quantity,
          item_price: config.priceCents / 100,
          shipping_amount: shippingCents / 100,
          stripe_session_id: session.id,
          stripe_payment_intent_id: payment.id,
          artwork_path: artworkPath,
          design_approved_at: approvedAt,
          approved_artwork_hash: verifiedHash,
          approval_version: approvalVersion,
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
        existingOrderMatches(duplicate.data)
      ) {
        if (!testMode) {
          const saved = await admin.from("order_shipping")
            .select("order_id").eq("order_id", duplicate.data.id).maybeSingle();
          if (saved.error || !saved.data) {
            return reply({ error: "Existing order requires shipping reconciliation." }, 503);
          }
        }
        return reply({
          success: true,
          testMode,
          paymentVerified: true,
          designApprovalVerified: true,
          orderRecorded: true,
          alreadyRecorded: true,
          orderId: duplicate.data.id,
          fulfillmentEnabled: false,
        });
      }
    }

    if (orderError || typeof orderId !== "string") {
      console.error("Order recording failed:", orderError);

      return reply(
        { error: "Payment verified, but order recording failed." },
        500
      );
    }

    return reply({
      success: true,
      testMode,
      paymentVerified: true,
      artworkValid: true,
      designApprovalVerified: true,
      designApprovedAt: approvedAt,
      orderRecorded: true,
      alreadyRecorded: false,
      orderId,
      amountPaid: session.amount_total,
      currency: config.currency,
      fulfillmentEnabled: false,
    });

  } catch (error) {
    console.error("Order verification failed:", error);

    return reply(
      { error: "Unable to verify order." },
      500
    );
  }
}
