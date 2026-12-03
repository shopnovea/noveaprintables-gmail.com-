
import { NextResponse } from "next/server";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const password = process.env.MOUSE_PAD_TEST_PASSWORD;
    const supplied = request.headers.get("x-test-password") || "";

    if (!password) {
      return NextResponse.json(
        { error: "Artwork testing is disabled." },
        { status: 503 }
      );
    }

    const a = Buffer.from(supplied);
    const b = Buffer.from(password);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !serviceKey || !anonKey) {
      return NextResponse.json(
        { error: "Storage is not configured." },
        { status: 503 }
      );
    }

    // Verify the signed-in customer.
    const authorization = request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please sign in before saving your artwork." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice(7).trim();

    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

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

    const buffer = Buffer.from(await file.arrayBuffer());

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

    if (width !== 2925 || height !== 2502) {
      return NextResponse.json(
        { error: "Artwork must be 2925 × 2502 pixels." },
        { status: 400 }
      );
    }

    const artworkId = randomUUID();

    // Store artwork under the verified customer's account.
    const filePath =
      `test/mouse-pad/${user.id}/${artworkId}.png`;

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
      testMode: true,
      artworkId,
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
