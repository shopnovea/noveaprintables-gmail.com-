import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkProduct, addProducts } from "../../../../lib/owner-added-products";

/** Owner-only (12/24): Management → Add new products.
 * check: one Printify product number → U.S. printer, hidden price check,
 *   proposed $5-profit prices (saved as pending, not in the shop).
 * add: owner-ticked pending products → shop and checkout.
 * Never charges, orders or prints anything. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const noStore = { "Cache-Control": "no-store" };

async function ownerAuthorized(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !anon || !owner || !token) return false;
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  return !error && !!user?.email_confirmed_at && user.email?.trim().toLowerCase() === owner;
}

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request)))
    return NextResponse.json({ error: "Sign in to NOVÉA Management first." }, { status: 401, headers: noStore });
  const body = await request.json().catch(() => ({})) as { action?: unknown; id?: unknown; ids?: unknown };
  try {
    if (body.action === "check" && Number.isSafeInteger(body.id) && (body.id as number) > 0)
      return NextResponse.json({ result: await checkProduct(body.id as number) }, { headers: noStore });
    if (body.action === "add" && Array.isArray(body.ids)) {
      const ids = body.ids.filter((x): x is number => Number.isSafeInteger(x) && (x as number) > 0).slice(0, 200);
      if (!ids.length) return NextResponse.json({ error: "Tick at least one product." }, { status: 400, headers: noStore });
      return NextResponse.json(await addProducts(ids), { headers: noStore });
    }
    return NextResponse.json({ error: "Unknown request." }, { status: 400, headers: noStore });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message.slice(0, 200) : "Something went wrong. Try again." }, { status: 502, headers: noStore });
  }
}
