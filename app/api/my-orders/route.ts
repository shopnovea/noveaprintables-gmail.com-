import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "Vary": "Authorization" },
  });
}

/**
 * Signed-in customer order history. Only the authenticated buyer's records
 * are ever returned. The server's service role stays server-side.
 *
 * A direct browser query of orders relies on Data API grants / RLS that can
 * change independently of production order-recording privileges. This route
 * makes the buyer restriction explicit without relaxing table policies.
 */
export async function GET(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) {
      return reply({ error: "Order history is temporarily unavailable." }, 503);
    }

    const authorization = request.headers.get("authorization") || "";
    if (!authorization.startsWith("Bearer ")) {
      return reply({ error: "Sign in to see your orders." }, 401);
    }
    const token = authorization.slice(7).trim();
    if (!token) return reply({ error: "Sign in to see your orders." }, 401);

    const auth = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await auth.auth.getUser(token);
    if (authError || !user?.id || !user.email_confirmed_at) {
      return reply({ error: "Please sign in again to view your orders." }, 401);
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await admin
      .from("orders")
      .select(`
        id,
        product_type,
        product_name,
        quantity,
        item_price,
        shipping_amount,
        status,
        printify_status,
        printify_shipments,
        shipped_at,
        delivered_at,
        tracking_synced_at,
        tracking_number,
        tracking_url,
        shipping_carrier,
        created_at,
        stripe_session_id
      `)
      .eq("buyer_id", user.id)
      .eq("is_test", false)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      // The query deliberately excludes cost, supplier credentials, shipping
      // addresses and any other users' order records.
      console.error("NOVÉA customer order history query failed:", error.code);
      return reply({ error: "Order history couldn't be loaded. Please try again." }, 503);
    }

    return reply({ orders: data || [] });
  } catch {
    console.error("NOVÉA customer order history request failed.");
    return reply({ error: "Order history couldn't be loaded. Please try again." }, 503);
  }
}
