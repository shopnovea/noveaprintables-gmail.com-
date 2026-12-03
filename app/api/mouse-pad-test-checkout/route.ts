
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_TEST_SECRET_KEY;
    const testPassword = process.env.MOUSE_PAD_TEST_PASSWORD;

    // Never allow a live Stripe key.
    if (!secretKey || !secretKey.startsWith("sk_test_")) {
      return NextResponse.json(
        { error: "Stripe sandbox key is not configured." },
        { status: 503 }
      );
    }

    // Keep checkout disabled until private access is configured.
    if (!testPassword) {
      return NextResponse.json(
        { error: "Private test checkout is disabled." },
        { status: 503 }
      );
    }

    const suppliedPassword =
      request.headers.get("x-test-password") || "";

    const supplied = Buffer.from(suppliedPassword);
    const expected = Buffer.from(testPassword);

    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const stripe = new Stripe(secretKey);

    const baseUrl = "https://noveaodelis.com";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      payment_method_types: ["card"],

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "NOVÉA Personalized Mouse Pad",
              description:
                "9 × 8 inch rectangular mouse pad. Free US shipping. TEST ORDER ONLY.",
            },
            unit_amount: 1499,
          },
          quantity: 1,
        },
      ],

      shipping_address_collection: {
        allowed_countries: ["US"],
      },

      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: "Free US Shipping",
            fixed_amount: {
              amount: 0,
              currency: "usd",
            },
          },
        },
      ],

      metadata: {
        product: "mouse-pad",
        blueprint_id: "608",
        provider_id: "28",
        variant_id: "71923",
        test_order: "true",
        fulfillment: "disabled",
      },

      success_url:
        `${baseUrl}/creative-studio/products/mouse-pad?test_checkout=success`,

      cancel_url:
        `${baseUrl}/creative-studio/products/mouse-pad?test_checkout=cancelled`,
    });

    return NextResponse.json({
      success: true,
      testMode: true,
      url: session.url,
    });
  } catch (error) {
    console.error("Mouse pad test checkout failed:", error);

    return NextResponse.json(
      { error: "Unable to create test checkout." },
      { status: 500 }
    );
  }
}
