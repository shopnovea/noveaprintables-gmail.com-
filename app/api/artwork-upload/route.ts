
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID, timingSafeEqual } from "node:crypto";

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

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: "Storage is not configured." },
        { status: 503 }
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

    if (!buffer.subarray(0, 8).equals(pngSignature)) {
      return NextResponse.json(
        { error: "Invalid PNG artwork." },
        { status: 400 }
      );
    }

    const supabase = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const artworkId = randomUUID();
    const filePath = `test/mouse-pad/${artworkId}.png`;

    const { error } = await supabase.storage
      .from("customer-artwork")
      .upload(filePath, buffer, {
        contentType: "image/png",
        upsert: false,
      });

    if (error) {
      console.error("Artwork storage failed:", error.message);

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
    });

  } catch (error) {
    console.error("Artwork upload failed:", error);

    return NextResponse.json(
      { error: "Unable to process artwork." },
      { status: 500 }
    );
  }
}
