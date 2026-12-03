
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_TEST_SECRET_KEY;
    const password = process.env.MOUSE_PAD_TEST_PASSWORD;

    if (!secretKey || !secretKey.startsWith("sk_test_")) {
      return NextResponse.json(
        { error: "Stripe sandbox is not configured." },
        { status: 503 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Private verification is disabled." },
        { status: 503 }
      );
    }

    const supplied = Buffer.from(
      request.headers.get("x-test-password") || ""
    );

    const expected = Buffer.from(password);

    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const sessionId = body?.sessionId;

    if (
      typeof sessionId !== "string" ||
      !/^cs_test_[a-zA-Z0-9]+$/.test(sessionId) ||
      sessionId.length > 255
    ) {
      return NextResponse.json(
        { error: "A valid test session ID is required." },
        { status: 400 }
      );
    }

    const stripe = new Stripe(secretKey);

    const session = await stripe.checkout.sessions.retrieve(
      sessionId,
      {
        expand: ["payment_intent"],
      }
    );

    if (session.livemode) {
      return NextResponse.json(
        { error: "Live transactions are not permitted." },
        { status: 403 }
      );
    }

    const paymentIntent =
      typeof session.payment_intent === "object"
        ? session.payment_intent
        : null;

    const sessionMetadata = session.metadata || {};
    const paymentMetadata = paymentIntent?.metadata || {};

    const artworkId =
      sessionMetadata.artwork_id ||
      paymentMetadata.artwork_id ||
      session.client_reference_id ||
      "";

    let artworkExists = false;
    let artworkValid = false;
    let artworkPath = "";
    let artworkCheck = "No valid artwork identifier found.";

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        artworkId
      )
    ) {
      artworkPath = `test/mouse-pad/${artworkId}.png`;

      if (supabaseUrl && serviceKey) {
        const response = await fetch(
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

        artworkExists = response.ok;

        if (response.ok) {
          const buffer = Buffer.from(
            await response.arrayBuffer()
          );

          const signature = Buffer.from([
            137, 80, 78, 71, 13, 10, 26, 10
          ]);

          artworkValid =
            buffer.length >= 33 &&
            buffer.length <= 4 * 1024 * 1024 &&
            buffer.subarray(0, 8).equals(signature) &&
            buffer.toString("ascii", 12, 16) === "IHDR" &&
            buffer.readUInt32BE(16) === 2925 &&
            buffer.readUInt32BE(20) === 2502;

          artworkCheck = artworkValid
            ? "Artwork found with valid PNG header and dimensions."
            : "Artwork found but failed validation.";
        } else {
          artworkCheck =
            `Storage verification failed (${response.status}).`;
        }
      } else {
        artworkCheck = "Storage credentials are missing.";
      }
    }

    const paymentVerified =
      session.status === "complete" &&
      session.payment_status === "paid" &&
      paymentIntent?.status === "succeeded" &&
      session.amount_total === 1499 &&
      session.currency === "usd";

    const metadataMatches =
      artworkId !== "" &&
      sessionMetadata.artwork_id === artworkId &&
      paymentMetadata.artwork_id === artworkId &&
      sessionMetadata.product === "mouse-pad" &&
      paymentMetadata.product === "mouse-pad" &&
      sessionMetadata.test_order === "true" &&
      paymentMetadata.test_order === "true" &&
      sessionMetadata.fulfillment === "disabled" &&
      paymentMetadata.fulfillment === "disabled" &&
      sessionMetadata.artwork_path === artworkPath &&
      paymentMetadata.artwork_path === artworkPath;

    return NextResponse.json(
      {
        success: true,
        testMode: true,
        paymentVerified,
        metadataMatches,
        artworkExists,
        artworkValid,
        artworkCheck,
        sessionStatus: session.status,
        paymentStatus: session.payment_status,
        paymentIntentStatus:
          paymentIntent?.status || null,
        amountPaid: paymentVerified
          ? session.amount_total
          : null,
        currency: session.currency,
        artworkId,
        artworkPath,
        sessionMetadata,
        paymentMetadata,
        verificationPassed:
          paymentVerified &&
          metadataMatches &&
          artworkExists &&
          artworkValid,
        fulfillmentEnabled: false,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("Test verification failed:", error);

    return NextResponse.json(
      { error: "Unable to verify test checkout." },
      { status: 500 }
    );
  }
}
