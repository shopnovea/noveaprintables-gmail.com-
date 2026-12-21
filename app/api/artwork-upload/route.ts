import {resolveKeepsakeProduct} from "../../../lib/baby-kids-product";

import { parseMerchType } from "../../../lib/merch-product-type";
import { NextResponse } from "next/server";
import { randomUUID, createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

import {
  getKeepsakeMode,
  getKeepsakeProduct, fulfillmentEnabled} from "../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const orderMode = getKeepsakeMode();
    const requestedTest = request.headers.get("x-novea-test-checkout") === "true";
    if (orderMode === "disabled" && !requestedTest) {
      return NextResponse.json(
        { error: "Keepsake ordering is coming soon." },
        { status: 503 }
      );
    }

    const testMode = requestedTest || orderMode === "test";

    const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (testMode && (!ownerEmail || (requestedTest &&
        (!process.env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_") ||
         !process.env.KEEPSAKE_TEST_WEBHOOK_SECRET?.startsWith("whsec_"))))) {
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
        { error: "Storage is not configured." },
        { status: 503 }
      );
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please sign in before saving your artwork." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7).trim();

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
    } = await authClient.auth.getUser(accessToken);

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

    const maxSize = 4 * 1024 * 1024;

    const contentLength = Number(
      request.headers.get("content-length")
    );

    if (
      !Number.isFinite(contentLength) ||
      contentLength > maxSize + 65536
    ) {
      return NextResponse.json(
        { error: "Artwork is too large." },
        { status: 413 }
      );
    }

    const formData = await request.formData();

    const requestedProduct =
      formData.get("productType") ?? "mouse-pad";

    if (typeof requestedProduct !== "string" ||
        (requestedProduct !== "mouse-pad" && !parseMerchType(requestedProduct))) {
      return NextResponse.json({ error: "Invalid keepsake product." }, { status: 400 });
    }

    const productType = requestedProduct;
    // This is the upload route used by the actual merchandise editor.
    // Match checkout's production release settings, but leave the
    // independent owner-only test path and existing mouse-pad flow intact.
    if (!testMode && productType.startsWith("merch-") &&
        (orderMode !== "live" || process.env.MERCH_CHECKOUT_ENABLED !== "true" ||
         !fulfillmentEnabled())) {
      return NextResponse.json(
        {error:"Merchandise ordering is not currently available."},
        {status:503}
      );
    }
    let config;
    try {
      // The server allowlist, never a browser-supplied price or print size,
      // determines whether this exact merchandise variant is valid.
      config = await resolveKeepsakeProduct(productType);
    } catch {
      return NextResponse.json({ error: "This product is not approved." }, { status: 409 });
    }
    if (String(formData.get("variantId") ?? config.variantId) !== String(config.variantId)) {
      return NextResponse.json({ error: "Variant does not match product." }, { status: 409 });
    }

    const file = formData.get("artwork");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No artwork received." },
        { status: 400 }
      );
    }

    if (file.type !== "image/png") {
      return NextResponse.json(
        { error: "Only PNG artwork is accepted." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > maxSize) {
      return NextResponse.json(
        { error: "Artwork must be under 4 MB." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(
      await file.arrayBuffer()
    );

    const pngSignature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]);

    if (
      buffer.length < 33 ||
      !buffer.subarray(0, 8).equals(pngSignature) ||
      buffer.toString("ascii", 12, 16) !== "IHDR"
    ) {
      return NextResponse.json(
        { error: "Invalid PNG artwork." },
        { status: 400 }
      );
    }

    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);

    if (
      width !== config.printWidth ||
      height !== config.printHeight
    ) {
      return NextResponse.json(
        {
          error:
            `Artwork must be ${config.printWidth} × ${config.printHeight} pixels.`,
        },
        { status: 400 }
      );
    }

    const artworkId = randomUUID();

    const artworkHash = createHash("sha256")
      .update(buffer)
      .digest("hex");

    if (requestedTest && !productType.startsWith("merch-"))
      return NextResponse.json({error:"Merchandise test mode only."},{status:400});
    const storageMode = testMode ? "test" : "live";

    const filePath =
      `${storageMode}/${productType}/${user.id}/${artworkId}.png`;

    const uploadUrl =
      `${supabaseUrl.replace(/\/$/, "")}` +
      `/storage/v1/object/customer-artwork/${filePath}`;

    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "image/png",
        "x-upsert": "false",
      },
      body: new Uint8Array(buffer),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "Artwork storage failed:",
        response.status
      );

      return NextResponse.json(
        { error: "Unable to save artwork." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      testMode,
      orderMode: testMode ? "test" : orderMode,
      productType,
      artworkId,
      artworkHash,
      filePath,
      width,
      height,
    });

  } catch (error) {
    console.error("Artwork upload failed:", error);

    return NextResponse.json(
      { error: "Unable to process artwork." },
      { status: 500 }
    );
  }
}
