
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRODUCT_ID = "7967c4b3-75ce-47a5-b21d-263c6298d794";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_TEST_SECRET_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      !secretKey?.startsWith("sk_test_") ||
      !supabaseUrl ||
      !anonKey ||
      !serviceKey
    ) {
      return reply(
        { error: "Test verification is not configured." },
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

    const body = await request.json().catch(() => null);

    const sessionId =
      typeof body?.sessionId === "string"
        ? body.sessionId.trim()
        : "";

    if (
      !/^cs_test_[a-zA-Z0-9]+$/.test(sessionId) ||
      sessionId.length > 255
    ) {
      return reply(
        { error: "Invalid test checkout session." },
        400
      );
    }

    const stripe = new Stripe(secretKey);

    const session =
      await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent"],
      });

    const payment =
      typeof session.payment_intent === "object"
        ? session.payment_intent
        : null;

    const metadata = session.metadata || {};
    const paymentMetadata = payment?.metadata || {};

    if (
      session.livemode ||
      payment?.livemode !== false ||
      session.mode !== "payment" ||
      session.status !== "complete" ||
      session.payment_status !== "paid" ||
      payment?.status !== "succeeded" ||
      session.amount_total !== 1499 ||
      payment.amount_received !== 1499 ||
      session.currency !== "usd" ||
      payment.currency !== "usd"
    ) {
      return reply(
        { error: "Test payment could not be verified." },
        400
      );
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

    const artworkPath =
      `test/mouse-pad/${user.id}/${artworkId}.png`;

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
      product.status !== "draft" ||
      Number(product.price) !== 14.99
    ) {
      return reply(
        { error: "Test product could not be verified." },
        503
      );
    }

    const requiredMetadata = {
      buyer_id: user.id,
      seller_id: product.seller_id,
      product_id: PRODUCT_ID,
      product: "mouse-pad",
      blueprint_id: "608",
      provider_id: "28",
      variant_id: "71923",
      artwork_id: artworkId,
      artwork_bucket: "customer-artwork",
      artwork_path: artworkPath,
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
        { error: "Order information could not be verified." },
        400
      );
    }

    // Return an existing order instead of creating a duplicate.
    async function findExistingOrder() {
      return admin
        .from("orders")
        .select(
          "id,buyer_id,is_test,stripe_payment_intent_id"
        )
        .eq("stripe_session_id", sessionId)
        .maybeSingle();
    }

    const existing = await findExistingOrder();

    if (existing.error) {
      throw existing.error;
    }

    if (existing.data) {
      if (
        existing.data.buyer_id !== user!.id ||
        existing.data.is_test !== true ||
        existing.data.stripe_payment_intent_id !== payment!.id
      ) {
        return reply(
          { error: "Order verification conflict." },
          409
        );
      }

      return reply({
        success: true,
        testMode: true,
        paymentVerified: true,
        orderRecorded: true,
        alreadyRecorded: true,
        orderId: existing.data.id,
        fulfillmentEnabled: false,
      });
    }

    // Verify the customer's private print artwork.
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
      artwork.length <= 4 * 1024 * 1024 &&
      artwork.subarray(0, 8).equals(signature) &&
      artwork.toString("ascii", 12, 16) === "IHDR" &&
      artwork.readUInt32BE(16) === 2925 &&
      artwork.readUInt32BE(20) === 2502;

    if (!artworkValid) {
      return reply(
        { error: "Print artwork failed validation." },
        400
      );
    }

    // Record a sandbox order only.
    const { data: order, error: orderError } =
      await admin
        .from("orders")
        .insert({
          buyer_id: user.id,
          seller_id: product.seller_id,
          product_id: PRODUCT_ID,
          product_name: product.title,
          quantity: 1,
          item_price: 14.99,
          commission: 0,
          shipping_amount: 0,
          status: "test_paid",
          stripe_session_id: session.id,
          stripe_payment_intent_id: payment.id,
          artwork_path: artworkPath,
          is_test: true,
          updated_at: new Date().toISOString(),
        })
        .select("id")
        .single();

    // Handle simultaneous verification requests safely.
    if (orderError?.code === "23505") {
      const duplicate = await findExistingOrder();

      if (
        !duplicate.error &&
        duplicate.data &&
        duplicate.data.buyer_id === user.id &&
        duplicate.data.is_test === true &&
        duplicate.data.stripe_payment_intent_id === payment.id
      ) {
        return reply({
          success: true,
          testMode: true,
          paymentVerified: true,
          orderRecorded: true,
          alreadyRecorded: true,
          orderId: duplicate.data.id,
          fulfillmentEnabled: false,
        });
      }
    }

    if (orderError || !order) {
      console.error("Test order recording failed:", orderError);

      return reply(
        { error: "Payment verified, but order recording failed." },
        500
      );
    }

    return reply({
      success: true,
      testMode: true,
      paymentVerified: true,
      artworkValid: true,
      orderRecorded: true,
      alreadyRecorded: false,
      orderId: order.id,
      amountPaid: 1499,
      currency: "usd",
      fulfillmentEnabled: false,
    });

  } catch (error) {
    console.error("Test order verification failed:", error);

    return reply(
      { error: "Unable to verify test order." },
      500
    );
  }
}
