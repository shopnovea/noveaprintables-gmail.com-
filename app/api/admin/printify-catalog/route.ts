import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";

/** Owner-only, read-only: every product type in Printify's catalog
 * (id, name, brand, model). Creates nothing, changes nothing. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;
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
  try {
    const { token } = getPrintifyConfig();
    const r = await fetch("https://api.printify.com/v1/catalog/blueprints.json",
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(25000) });
    if (!r.ok) return NextResponse.json({ error: "Printify catalog unavailable (HTTP " + r.status + "). Try again in a minute." }, { status: 502, headers: noStore });
    const list = await r.json() as Array<{ id?: unknown; title?: unknown; brand?: unknown; model?: unknown }>;
    const items = (Array.isArray(list) ? list : []).filter(b => Number.isSafeInteger(b.id) && typeof b.title === "string")
      .map(b => ({ blueprintId: b.id as number, title: (b.title as string).trim(),
        brand: typeof b.brand === "string" ? b.brand : "", model: typeof b.model === "string" ? b.model : "" }));
    return NextResponse.json({ items }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Printify catalog unavailable. Try again in a minute." }, { status: 502, headers: noStore });
  }
}
