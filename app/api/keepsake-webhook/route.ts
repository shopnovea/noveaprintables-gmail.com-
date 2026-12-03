
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRODUCT_ID = "7967c4b3-75ce-47a5-b21d-263c6298d794";

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status });
}

export async function POST(request: Request) {
  try {
    const stripeKey = process.env.STRIPE_TEST_SECRET_KEY;
    const webhookSecret =
      process.env.KEEPSAKE_TEST_WEBHOOK_SECRET;

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !stripeKey?.startsWith("sk_test_") ||
      !webhookSecret ||
      !supabaseUrl ||
      !serviceKey
    ) {
      return reply(
        { error: "Keepsake webhook is not configured." },
        503
      );
    }

    const stripe = new Stripe(stripeKey);

    const signature =
      request.headers.get("stripe-signature");

    if (!signature) {
      return reply(
        { error: "Missing Stripe signature." },
        400
      );
    }

    const rawBody = await request.text();

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret
      );
    } catch {
      return reply(
        { error: "Invalid webhook signature." },
        400
      );
    }

    if (event.livemode) {
      return reply(
        { error: "Live keepsake orders are disabled." },
        400
      );
    }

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

    if (eventSession.metadata?.product !== "mouse-pad") {
      return reply({
        received: true,
        ignored: true,
      });
    }

    const session =
      await stripe.checkout.sessions.retrieve(
        eventSession.id,
        { expand: ["payment_intent"] }
      );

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
      session.livemode ||
      payment.livemode ||
      session.mode !== "payment" ||
      session.status !== "complete" ||
      session.payment_status !== "paid" ||
      payment.status !== "succeeded" ||
      session.amount_total !== 1499 ||
      payment.amount_received !== 1499 ||
      session.currency !== "usd" ||
      payment.currency !== "usd"
    ) {
      return reply(
        { error: "Payment verification failed." },
        400
      );
    }

    const metadata = session.metadata || {};
    const paymentMetadata = payment.metadata || {};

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
      metadata.approval_version !== "1" ||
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
      product.status !== "draft" ||
      Number(product.price) !== 14.99
    ) {
      return reply(
        { error: "Product verification failed." },
        503
      );
    }

    const artworkPath =
      `test/mouse-pad/${buyerId}/${artworkId}.png`;

    const requiredMetadata = {
      buyer_id: buyerId,
      seller_id: product.seller_id,
      product_id: PRODUCT_ID,
      product: "mouse-pad",
      blueprint_id: "608",
      provider_id: "28",
      variant_id: "71923",
      artwork_id: artworkId,
      artwork_bucket: "customer-artwork",
      artwork_path: artworkPath,
      design_approved: "true",
      design_approved_at: approvedAt,
      approved_artwork_hash: approvedHash,
      approval_version: "1",
      test_order: "true",
      fulfillment: "disabled",
    };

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
        order.is_test === true &&
        order.stripe_payment_intent_id === paymentId &&
        order.artwork_path === artworkPath &&
        Date.parse(order.design_approved_at) === approvalTime &&
        order.approved_artwork_hash === approvedHash &&
        order.approval_version === "1"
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

      return reply({
        received: true,
        alreadyRecorded: true,
        orderId: existing.data.id,
        fulfillmentEnabled: false,
      });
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
      artwork.length > 4 * 1024 * 1024 ||
      !artwork.subarray(0, 8).equals(pngSignature) ||
      artwork.toString("ascii", 12, 16) !== "IHDR" ||
      artwork.readUInt32BE(16) !== 2925 ||
      artwork.readUInt32BE(20) !== 2502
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

    const { data: order, error: orderError } =
      await admin
        .from("orders")
        .insert({
          buyer_id: buyerId,
          seller_id: product.seller_id,
          product_id: PRODUCT_ID,
          product_name: product.title,
          quantity: 1,
          item_price: 14.99,
          commission: 0,
          shipping_amount: 0,
          status: "test_paid",
          stripe_session_id: session.id,
          stripe_payment_intent_id: paymentId,
          artwork_path: artworkPath,
          design_approved_at: approvedAt,
          approved_artwork_hash: verifiedHash,
          approval_version: "1",
          is_test: true,
          updated_at: new Date().toISOString(),
        })
        .select("id")
        .single();

    if (orderError?.code === "23505") {
      const duplicate = await findExistingOrder();

      if (
        !duplicate.error &&
        duplicate.data &&
        orderMatches(duplicate.data)
      ) {
        return reply({
          received: true,
          alreadyRecorded: true,
          orderId: duplicate.data.id,
          fulfillmentEnabled: false,
        });
      }
    }

    if (orderError || !order) {
      console.error(
        "Keepsake order recording failed:",
        orderError
      );

      return reply(
        { error: "Order recording failed." },
        500
      );
    }

    return reply({
      received: true,
      orderRecorded: true,
      orderId: order.id,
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
