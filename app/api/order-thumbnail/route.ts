import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

// Small preview of the design saved with one of the signed-in customer's own
// orders, for the My Orders list. Read-only; only the owner's own order.
export async function GET(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) return reply("Not configured.", 503);
    const authorization = request.headers.get("authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) return reply("Sign in to view your orders.", 401);
    const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await auth.auth.getUser(authorization.slice(7).trim());
    if (authError || !user?.email_confirmed_at) return reply("Please sign in again.", 401);

    const orderId = new URL(request.url).searchParams.get("orderId") ?? "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId))
      return reply("Invalid order reference.", 400);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: order, error } = await admin.from("orders")
      .select("id,buyer_id,is_test,artwork_path")
      .eq("id", orderId).eq("buyer_id", user.id).maybeSingle();
    if (error || !order) return reply("Order not found for this account.", 404);
    const path = typeof order.artwork_path === "string" ? order.artwork_path : "";
    const prefix = (order.is_test ? "test/" : "live/");
    // Only the customer's own artwork folder: <mode>/<product>/<their id>/<uuid>.png
    const parts = path.split("/");
    if (!path.startsWith(prefix) || parts.length !== 4 || parts[2] !== user.id ||
        !/^[a-z0-9-]{3,40}$/.test(parts[1]) || !/^[0-9a-f-]{36}\.png$/i.test(parts[3]))
      return reply("Design preview unavailable.", 404);

    const { data: stored, error: storageError } = await admin.storage.from("customer-artwork").download(path);
    if (storageError || !stored) return reply("Design preview unavailable.", 404);
    const small = await sharp(Buffer.from(await stored.arrayBuffer()), { limitInputPixels: 120_000_000 })
      .resize(160, 160, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png().toBuffer();
    return new NextResponse(new Uint8Array(small), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        // The approved artwork of a paid order never changes.
        "Cache-Control": "private, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return reply("Design preview unavailable.", 500);
  }
}
