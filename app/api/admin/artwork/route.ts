import { LARGE_ARTWORK_LIMIT } from "../../../../lib/artwork-limits";

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(error: string, status: number) {
  return NextResponse.json(
    { error },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function GET(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const owner = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (!url || !anonKey || !serviceKey || !owner) {
      return reply("Artwork access is not configured.", 503);
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply("Please sign in.", 401);
    }

    const auth = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await auth.auth.getUser(
      authorization.slice(7).trim()
    );

    if (
      authError ||
      !user?.email_confirmed_at ||
      user.email?.trim().toLowerCase() !== owner
    ) {
      return reply("Access denied.", 403);
    }

    const orderId =
      new URL(request.url).searchParams.get("orderId") || "";

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
    ) {
      return reply("Invalid order ID.", 400);
    }

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: order, error: orderError } =
      await admin
        .from("orders")
        .select(`
          id,
          artwork_path,
          approved_artwork_hash,
          design_approved_at
        `)
        .eq("id", orderId)
        .not("stripe_session_id", "is", null)
        .maybeSingle();

    if (orderError || !order) {
      return reply("Order not found.", 404);
    }

    if (
      !order.artwork_path ||
      !order.approved_artwork_hash ||
      !order.design_approved_at
    ) {
      return reply("Approved artwork is unavailable.", 404);
    }

    const { data: artwork, error: artworkError } =
      await admin.storage
        .from("customer-artwork")
        .download(order.artwork_path);

    if (artworkError || !artwork) {
      return reply("Artwork could not be retrieved.", 404);
    }

    const bytes = Buffer.from(
      await artwork.arrayBuffer()
    );

    const hash = createHash("sha256")
      .update(bytes)
      .digest("hex");

    if (hash !== order.approved_artwork_hash) {
      return reply(
        "Artwork does not match the approved design.",
        409
      );
    }

    const signature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]);

    if (
      bytes.length < 33 ||
      bytes.length > LARGE_ARTWORK_LIMIT ||
      !bytes.subarray(0, 8).equals(signature) ||
      bytes.toString("ascii", 12, 16) !== "IHDR"
    ) {
      return reply("Invalid artwork file.", 400);
    }

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, no-store",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    });

  } catch {
    return reply("Unable to retrieve artwork.", 500);
  }
}
