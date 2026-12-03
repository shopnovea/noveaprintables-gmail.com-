
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const secretKey = process.env.STRIPE_TEST_SECRET_KEY;

    const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (!secretKey || !secretKey.startsWith("sk_test_")) {
      return NextResponse.json(
        { error: "Stripe sandbox key is not configured." },
        { status: 503 }
      );
    }

    if (!ownerEmail) {
      return NextResponse.json(
        { error: "Keepsake checkout is disabled." },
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

    if (
      !user.email_confirmed_at ||
      user.email?.trim().toLowerCase() !== ownerEmail
    ) {
      return NextResponse.json(
        { error: "Keepsake ordering is not available yet." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    const artworkId = body?.artworkId;
    const approvedArtworkHash = body?.artworkHash;

    if (
      body?.designApproved !== true ||
      body?.approvalVersion !== "1"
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

    const productId =
      "7967c4b3-75ce-47a5-b21d-263c6298d794";

    const { data: product, error: productError } =
      await admin
        .from("products")
        .select("id, seller_id, title, price, status")
        .eq("id", productId)
        .single();

    if (
      productError ||
      !product ||
      product.status !== "draft" ||
      Number(product.price) !== 14.99
    ) {
      return NextResponse.json(
        { error: "Test product could not be verified." },
        { status: 503 }
      );
    }

    const filePath =
      `test/mouse-pad/${user.id}/${artworkId}.png`;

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
      artwork.length > 4 * 1024 * 1024 ||
      !artwork.subarray(0, 8).equals(pngSignature) ||
      artwork.toString("ascii", 12, 16) !== "IHDR" ||
      artwork.readUInt32BE(16) !== 2925 ||
      artwork.readUInt32BE(20) !== 2502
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

    const designApprovedAt = new Date().toISOString();

    const stripe = new Stripe(secretKey);
    const baseUrl = "https://noveaodelis.com";

    const metadata = {
      buyer_id: user.id,
      seller_id: product.seller_id,
      product_id: product.id,
      product: "mouse-pad",
      blueprint_id: "608",
      provider_id: "28",
      variant_id: "71923",
      artwork_id: artworkId,
      artwork_bucket: "customer-artwork",
      artwork_path: filePath,
      design_approved: "true",
      design_approved_at: designApprovedAt,
      approved_artwork_hash: verifiedArtworkHash,
      approval_version: "1",
      test_order: "true",
      fulfillment: "disabled",
    };

    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      payment_method_types: ["card"],

      customer_email: user.email,

      client_reference_id: user.id,

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: product.title,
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

      metadata,

      payment_intent_data: {
        metadata,
      },

      success_url:
        `${baseUrl}/creative-studio/products/mouse-pad?test_checkout=success&session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${baseUrl}/creative-studio/products/mouse-pad?test_checkout=cancelled`,
    });

    return NextResponse.json({
      success: true,
      testMode: true,
      artworkId,
      designApprovedAt,
      artworkHash: verifiedArtworkHash,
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
