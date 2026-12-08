import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { LARGE_ARTWORK_LIMIT } from "../../../lib/artwork-limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(error: string, status: number) {
  return NextResponse.json({ error }, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

// Authenticated, read-only access to the exact approved print file recorded
// for the signed-in customer's order. Never use a fresh editor draft here.
export async function GET(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) {
      return reply("Order artwork access is not configured.", 503);
    }

    const authorization = request.headers.get("authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) {
      return reply("Sign in to view your order artwork.", 401);
    }

    const auth = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } =
      await auth.auth.getUser(authorization.slice(7).trim());
    if (authError || !user?.email_confirmed_at) {
      return reply("Please sign in again.", 401);
    }

    const orderId = new URL(request.url).searchParams.get("orderId") ?? "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) {
      return reply("Invalid order reference.", 400);
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: order, error: orderError } = await admin
      .from("orders")
      .select("id,buyer_id,product_type,is_test,status,stripe_session_id,artwork_path,approved_artwork_hash,design_approved_at")
      .eq("id", orderId)
      .eq("buyer_id", user.id)
      .maybeSingle();

    if (orderError || !order) {
      return reply("Order not found for this account.", 404);
    }
    if (
      order.product_type !== "mouse-pad" ||
      !order.stripe_session_id ||
      !["paid", "confirmed", "processing", "in_production", "shipped", "delivered"].includes(order.status) ||
      !order.design_approved_at ||
      typeof order.approved_artwork_hash !== "string" ||
      !/^[0-9a-f]{64}$/i.test(order.approved_artwork_hash) ||
      typeof order.artwork_path !== "string" ||
      !order.artwork_path.startsWith(`${order.is_test ? "test" : "live"}/mouse-pad/${user.id}/`) ||
      !/\/[0-9a-f-]{36}\.png$/i.test(order.artwork_path)
    ) {
      return reply("Verified order artwork is unavailable.", 409);
    }

    const { data: stored, error: storageError } = await admin.storage
      .from("customer-artwork")
      .download(order.artwork_path);
    if (storageError || !stored) {
      return reply("Order artwork could not be retrieved.", 404);
    }
    const bytes = Buffer.from(await stored.arrayBuffer());
    const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (
      bytes.length < 33 ||
      bytes.length > LARGE_ARTWORK_LIMIT ||
      !bytes.subarray(0, 8).equals(pngHeader) ||
      bytes.toString("ascii", 12, 16) !== "IHDR" ||
      bytes.readUInt32BE(16) !== 2925 ||
      bytes.readUInt32BE(20) !== 2502
    ) {
      return reply("The saved print file is not valid.", 409);
    }
    const actualHash = createHash("sha256").update(bytes).digest("hex");
    if (actualHash !== order.approved_artwork_hash.toLowerCase()) {
      return reply("The stored file does not match the approved order artwork.", 409);
    }
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return reply("Unable to load the approved order artwork.", 500);
  }
}
