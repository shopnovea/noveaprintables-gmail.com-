import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";

/** Owner-only, read-only: every product type in Printify's catalog
 * (id, name, brand, model). Creates nothing, changes nothing. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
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
  let body: { action?: unknown; ids?: unknown } = {};
  try { body = await request.json(); } catch { /* list */ }
  if (body.action === "prices") return prices(body.ids);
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

/** Owner 12/24: Printify's catalog doesn't share prices, so this tells, for up
 * to 10 products, how many printers make each one and how many are in the
 * U.S. Read-only: creates nothing, changes nothing. */
const providerCountry = new Map<number, string>();
async function prices(raw: unknown) {
  const ids = (Array.isArray(raw) ? raw : []).filter((x): x is number => Number.isSafeInteger(x) && (x as number) > 0).slice(0, 10);
  if (!ids.length) return NextResponse.json({ error: "No products." }, { status: 400, headers: noStore });
  const { token } = getPrintifyConfig();
  const get = async <T,>(path: string): Promise<T> => {
    const r = await fetch("https://api.printify.com/v1" + path,
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json() as T;
  };
  const countryOf = async (id: number) => {
    if (providerCountry.has(id)) return providerCountry.get(id)!;
    try {
      const p = await get<{ location?: { country?: string } }>("/catalog/print_providers/" + id + ".json");
      const c = String(p.location?.country ?? "").toUpperCase(); providerCountry.set(id, c); return c;
    } catch { return ""; }
  };
  const out = [];
  for (const id of ids) {
    try {
      const providers = (await get<Array<{ id?: number }>>("/catalog/blueprints/" + id + "/print_providers.json"))
        .filter(p => Number.isSafeInteger(p.id));
      let us = 0;
      for (const p of providers) { const c = await countryOf(p.id as number); if (c === "US" || c === "UNITED STATES" || c === "USA") us++; }
      out.push({ blueprintId: id, printers: providers.length, usPrinters: us, ok: true });
    } catch { out.push({ blueprintId: id, printers: 0, usPrinters: 0, ok: false }); }
  }
  return NextResponse.json({ prices: out }, { headers: noStore });
}
