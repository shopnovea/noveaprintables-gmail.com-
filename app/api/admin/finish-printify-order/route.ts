import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { finishHeldPrintifyOrder } from "../../../../lib/automatic-fulfillment";

/** Owner only (12/26). Finishes an order held right after its Printify order
 * was made. Checks only; it never creates a Printify order and never sends to
 * production itself (the 15-minute job does that with its usual checks). */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const reply = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !anon || !service || !owner) return reply({ error: "Not configured." }, 503);
  if (!token) return reply({ error: "Please sign in." }, 401);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) return reply({ error: "Access denied." }, 403);
  const body = await request.json().catch(() => ({})) as { orderId?: unknown };
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) return reply({ error: "Invalid order ID." }, 400);
  const db = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const r = await finishHeldPrintifyOrder(db as never, orderId);
    return reply(r.ok ? { success: true, message: r.message } : { error: r.message }, r.ok ? 200 : 409);
  } catch (e) {
    return reply({ error: "Not finished: " + (e instanceof Error ? e.message.slice(0, 200) : "check failed") + " Nothing was sent." }, 409);
  }
}
