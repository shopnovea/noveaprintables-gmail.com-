import { LARGE_ARTWORK_LIMIT } from "../../../lib/artwork-limits";

import { NextResponse } from "next/server";
import Stripe from "stripe";
import {checkRecentPaidPurchase} from "../../../lib/checkout-repeat-protection";
import { getMousePadShippingQuote } from "../../../lib/keepsake-shipping";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

import {
  getKeepsakeMode,
  getKeepsakeStripeKey,
  KEEPSAKE_PRODUCTS,
} from "../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const orderMode = getKeepsakeMode();

    if (orderMode === "disabled") {
      return NextResponse.json(
        { error: "Keepsake ordering is coming soon." },
        { status: 503 }
      );
    }

    // Live checkout requires the dedicated webhook configuration.
    // Live payments require the dedicated signing secret.
    if (orderMode === "live" &&
        !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_")) {
      return NextResponse.json(
        { error: "Live payment processing is not configured." },
        { status: 503 }
      );
    }

    const testMode = orderMode === "test";
    const secretKey = getKeepsakeStripeKey();

    console.log("Keepsake configuration check", {
      orderMode,
      liveKeyPresent: Boolean(process.env.STRIPE_SECRET_KEY),
      liveKeyPrefixValid:
        process.env.STRIPE_SECRET_KEY?.trim().startsWith("sk_live_") === true,
      resolvedKeyPresent: Boolean(secretKey),
    });



    const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (!secretKey) {
      return NextResponse.json(
        { error: "Payment processing is not configured." },
        { status: 503 }
      );
    }

    if (testMode && !ownerEmail) {
      return NextResponse.json(
        { error: "Keepsake testing is disabled." },
        { status: 503 }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const anonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !serviceKey || !anonKey) {
      return NextResponse.json(
        { error: "Customer storage is not configured." },
        { status: 503 }
      );
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please sign in before checkout." },
        { status: 401 }
      );
    }

    const authClient = createClient(
      supabaseUrl,
      anonKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(
      authorization.slice(7).trim()
    );

    if (authError || !user) {
      return NextResponse.json(
        { error: "Your session has expired. Please sign in again." },
        { status: 401 }
      );
    }

    if (!user.email_confirmed_at || !user.email) {
      return NextResponse.json(
        { error: "Please confirm your email before ordering." },
        { status: 403 }
      );
    }

    if (
      testMode &&
      user.email.trim().toLowerCase() !== ownerEmail
    ) {
      return NextResponse.json(
        { error: "Keepsake ordering is not available yet." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const requestedType = body?.productType ?? "mouse-pad";
    if (typeof requestedType !== "string" || !Object.prototype.hasOwnProperty.call(KEEPSAKE_PRODUCTS, requestedType)) {
      return NextResponse.json({ error: "Unsupported product." }, { status: 409 });
    }
    const productType = requestedType as keyof typeof KEEPSAKE_PRODUCTS;
    const config = KEEPSAKE_PRODUCTS[productType];
    if (!config.enabled || (body?.variantId !== undefined && String(body.variantId) !== String(config.variantId)) || (body?.quantity !== undefined && body.quantity !== config.quantity)) {
      return NextResponse.json({ error: "Product configuration is unavailable." }, { status: 409 });
    }
    // Other products remain blocked until verification and shipping support are complete.
    if (requestedType !== "mouse-pad") {
      return NextResponse.json({ error: "Product checkout is not yet verified." }, { status: 409 });
    }

    const artworkId = body?.artworkId;
    const approvedArtworkHash = body?.artworkHash;

    if (
      body?.designApproved !== true ||
      body?.approvalVersion !== config.approvalVersion
    ) {
      return NextResponse.json(
        { error: "Please review and approve your design before checkout." },
        { status: 400 }
      );
    }

    if (
      typeof artworkId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        artworkId
      )
    ) {
      return NextResponse.json(
        { error: "A valid saved artwork is required." },
        { status: 400 }
      );
    }

    if (
      typeof approvedArtworkHash !== "string" ||
      !/^[0-9a-f]{64}$/.test(approvedArtworkHash)
    ) {
      return NextResponse.json(
        { error: "Artwork approval could not be verified." },
        { status: 400 }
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

    const { data: profile, error: profileError } =
      await admin
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Customer profile could not be verified." },
        { status: 400 }
      );
    }

    const { data: product, error: productError } =
      await admin
        .from("products")
        .select("id, seller_id, title, price, status")
        .eq("id", config.productId)
        .single();

    const validProductStatus = testMode
      ? product?.status === "draft" ||
        product?.status === "active"
      : product?.status === "active";

    if (
      productError ||
      !product ||
      !validProductStatus ||
      Math.round(Number(product.price) * 100) !==
        config.priceCents
    ) {
      return NextResponse.json(
        { error: "Product configuration could not be verified." },
        { status: 503 }
      );
    }

    const storageMode = testMode ? "test" : "live";

    const filePath =
      `${storageMode}/${productType}/${user.id}/${artworkId}.png`;

    const artworkUrl =
      `${supabaseUrl.replace(/\/$/, "")}` +
      `/storage/v1/object/authenticated/customer-artwork/${filePath}`;

    const artworkResponse = await fetch(artworkUrl, {
      method: "GET",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      cache: "no-store",
    });

    if (!artworkResponse.ok) {
      return NextResponse.json(
        { error: "Saved artwork could not be verified." },
        { status: 400 }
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
      return NextResponse.json(
        { error: "Saved artwork is not valid for this product." },
        { status: 400 }
      );
    }

    const verifiedArtworkHash = createHash("sha256")
      .update(artwork)
      .digest("hex");

    if (verifiedArtworkHash !== approvedArtworkHash) {
      return NextResponse.json(
        { error: "Your artwork has changed. Please review and approve it again." },
        { status: 409 }
      );
    }

    // Require an explicit second consent if this account has already paid for
    // this exact product within the past seven days. Prevents accidental
    // repeat checkout even when the artwork upload receives a new UUID.
    if (!testMode) {
      let prior;
      try {
        prior=await checkRecentPaidPurchase(admin,user.id,productType,verifiedArtworkHash);
      } catch {
        return NextResponse.json({
          error:"We could not check your previous orders. No payment was started. Please try again."
        },{status:503});
      }
      if(prior.recent && body?.confirmRepeatPurchase!==true) {
        return NextResponse.json({
          code:"REPEAT_PURCHASE_CONFIRMATION_REQUIRED",
          error:"You have already purchased a mouse pad in the last seven days. Check My Orders before paying again.",
          sameDesign:prior.sameDesign
        },{status:409});
      }
    }

    const shippingMethod = body?.shippingMethod ?? "economy";
    if (shippingMethod !== "economy" && shippingMethod !== "standard") {
      return NextResponse.json({ error: "Unsupported shipping method." }, { status: 400 });
    }
    let shippingCents: number = config.shippingCents;
    if (shippingMethod === "standard") {
      if (testMode ? !secretKey.startsWith("sk_test_") : !(secretKey.startsWith("sk_live_") || secretKey.startsWith("rk_live_"))) {
        return NextResponse.json({ error: "Payment environment could not be verified." }, { status: 503 });
      }
      const rates = await getMousePadShippingQuote();
      const economy = Array.isArray(rates.options) && rates.options.find((r: { method: string }) => r.method === "economy");
      const standard = Array.isArray(rates.options) && rates.options.find((r: { method: string }) => r.method === "standard");
      if (rates.variantId !== config.variantId || rates.currency !== "usd" || rates.country !== "US" || rates.quantity !== 1 || !economy || !standard || economy.supplierCents !== 499 || standard.supplierCents !== 619 || economy.included !== true || standard.proposedUpgradeCents !== 120 || config.shippingCents !== 0) {
        return NextResponse.json({ error: "Shipping rates changed or could not be verified. Please try again later." }, { status: 409 });
      }
      shippingCents = 120;
    }

    const designApprovedAt = new Date().toISOString();

    const stripe = new Stripe(secretKey);
    const baseUrl = "https://noveaodelis.com";

    const metadata = {
      buyer_id: user.id,
      seller_id: product.seller_id,
      product_id: product.id,
      product: productType,
      blueprint_id: String(config.blueprintId),
      provider_id: String(config.providerId),
      variant_id: String(config.variantId),
      artwork_id: artworkId,
      artwork_bucket: "customer-artwork",
      artwork_path: filePath,
      design_approved: "true",
      design_approved_at: designApprovedAt,
      approved_artwork_hash: verifiedArtworkHash,
      approval_version: config.approvalVersion,
      test_order: String(testMode),
      fulfillment: "disabled",
      order_mode: orderMode,
      price_cents: String(config.priceCents),
      shipping_cents: String(shippingCents),
      shipping_method: shippingMethod,
      quantity: String(config.quantity),
      currency: config.currency,
    };

    const checkoutParameter = testMode
      ? "test_checkout"
      : "checkout";

    const productUrl =
      `${baseUrl}/creative-studio/products/${productType}`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      payment_method_types: ["card"],

      customer_email: user.email,

      client_reference_id: user.id,

      line_items: [
        {
          price_data: {
            currency: config.currency,
            product_data: {
              name: config.name,
              description: testMode
                ? "Personalized mouse pad. TEST ORDER ONLY."
                : "Personalized 9 × 8 inch rectangular mouse pad.",
            },
            unit_amount: config.priceCents,
          },
          quantity: config.quantity,
        },
      ],

      phone_number_collection: {
        enabled: true,
      },

      shipping_address_collection: {
        allowed_countries: ["US"],
      },

      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name:
              shippingMethod === "standard"
                ? "Standard US Shipping"
                : shippingCents === 0 ? "Free US Shipping" : "US Shipping",
            fixed_amount: {
              amount: shippingCents,
              currency: config.currency,
            },
          },
        },
      ],

      metadata,

      payment_intent_data: {
        metadata,
      },

      success_url:
        `${productUrl}?${checkoutParameter}=success&session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${productUrl}?${checkoutParameter}=cancelled`,
    }, {idempotencyKey:
      (testMode?"novea-test-mouse-":"novea-live-mouse-")+
      user.id+"-"+artworkId+"-"+shippingMethod
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Checkout could not be opened." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      testMode,
      orderMode,
      artworkId,
      designApprovedAt,
      artworkHash: verifiedArtworkHash,
      url: session.url,
    });

  } catch (error) {
    console.error("Keepsake checkout failed:", error);

    return NextResponse.json(
      { error: "Unable to create checkout." },
      { status: 500 }
    );
  }
}
