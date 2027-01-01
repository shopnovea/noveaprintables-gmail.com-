import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { expansionPrintShops, expansionCurrentReview, clearExpansionPriceCache } from "../../../../lib/novea-expansion-sale";
import { checkProduct, confirmProviderSwitch } from "../../../../lib/owner-added-products";
import { hiddenProductIds, clearHiddenProductCache } from "../../../../lib/auto-hidden";
import { setProductsHidden } from "../../../../lib/hidden-photos";
import { isHiddenTitle } from "../../../../lib/hidden-products";

/** Owner 12/31: "Where is each product printed?" Owner-only and read-only:
 * lists every shop product with its Printify print shop and that shop's country.
 * Changes nothing in Printify or the shop. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120; // Owner 12/31: the U.S. cost check can take over a minute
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

const countryCache = new Map<number, { country: string; name: string; at: number }>();
const isUSCountry = (c: string) => c === "US" || c === "USA" || c === "UNITED STATES";

/** Owner 12/31: for products printed outside the U.S., which U.S. print shops also make them.
 *  Only looks; nothing is switched. */
async function usOptions(raw: unknown) {
  const ids = (Array.isArray(raw) ? raw : []).filter((x): x is number => Number.isSafeInteger(x) && (x as number) > 0).slice(0, 40);
  if (!ids.length) return NextResponse.json({ error: "No products." }, { status: 400, headers: noStore });
  const { token } = getPrintifyConfig();
  const get = async <T,>(path: string): Promise<T> => {
    const r = await fetch("https://api.printify.com/v1" + path,
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return await r.json() as T;
  };
  const country = async (id: number, title = "") => {
    const c = countryCache.get(id);
    if (c && Date.now() - c.at < 6 * 3600_000) return c.country;
    try {
      const p = await get<{ title?: string; location?: { country?: string } }>("/catalog/print_providers/" + id + ".json");
      const v = String(p.location?.country ?? "").toUpperCase();
      countryCache.set(id, { country: v, name: String(p.title ?? title), at: Date.now() }); return v;
    } catch { return ""; }
  };
  const started = Date.now();
  const out: Array<{ blueprintId: number; ok: boolean; us: string[] }> = [];
  let i = 0;
  async function worker() {
    while (i < ids.length && Date.now() - started < 48000) {
      const id = ids[i++];
      try {
        const providers = (await get<Array<{ id?: number; title?: string }>>("/catalog/blueprints/" + id + "/print_providers.json"))
          .filter(p => Number.isSafeInteger(p.id));
        const us: string[] = [];
        for (const p of providers) if (isUSCountry(await country(p.id as number, p.title))) us.push(String(p.title ?? "U.S. print shop"));
        out.push({ blueprintId: id, ok: true, us });
      } catch { out.push({ blueprintId: id, ok: false, us: [] }); }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return NextResponse.json({ results: out }, { headers: noStore });
}

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request)))
    return NextResponse.json({ error: "Sign in to NOVÉA Management first." }, { status: 401, headers: noStore });
  let body: { action?: unknown; ids?: unknown } = {};
  try { body = await request.json(); } catch { /* list */ }
  if (body.action === "usOptions") return usOptions(body.ids);
  // Owner 12/31: "get rid of the non-U.S. printers": hide them from the shop (can be shown again
  // in Hidden products & photos). Only products this page found printed outside the U.S.
  if (body.action === "hideNonUS") {
    const want = new Set((Array.isArray(body.ids) ? body.ids : []).filter((x): x is number => Number.isSafeInteger(x) && (x as number) > 0));
    const rows = await expansionPrintShops();
    const { token } = getPrintifyConfig();
    for (const pid of new Set(rows.filter(r => want.has(r.blueprintId)).map(r => r.providerId))) {
      if (countryCache.has(pid)) continue;
      try {
        const r = await fetch("https://api.printify.com/v1/catalog/print_providers/" + pid + ".json",
          { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
        if (r.ok) { const p = await r.json() as { title?: string; location?: { country?: string } };
          countryCache.set(pid, { country: String(p.location?.country ?? "").toUpperCase(), name: String(p.title ?? ""), at: Date.now() }); }
      } catch { /* left unhidden */ }
    }
    const list = rows.filter(r => want.has(r.blueprintId) && countryCache.has(r.providerId) && !isUSCountry(countryCache.get(r.providerId)!.country))
      .map(r => ({ id: r.blueprintId, title: r.title }));
    if (!list.length) return NextResponse.json({ error: "Nothing to hide. Reload the page and try again." }, { status: 400, headers: noStore });
    await setProductsHidden(list, true);
    clearHiddenProductCache();
    return NextResponse.json({ success: true, hidden: list.length }, { headers: noStore });
  }
  // Owner 12/31: move one product to a U.S. print shop. Step 1 checks costs (nothing changes for shoppers);
  // step 2, after she confirms, switches it. Customer prices are kept wherever they still make $5.
  if (body.action === "switchCheck" || body.action === "switchConfirm") {
    const id = Number((body as { id?: unknown }).id);
    if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ error: "Unknown product." }, { status: 400, headers: noStore });
    const current = await expansionCurrentReview(id);
    if (!current) return NextResponse.json({ error: "That product isn't in the shop list." }, { status: 404, headers: noStore });
    try {
      if (body.action === "switchCheck") {
        const cheaper = (body as { cheaper?: unknown }).cheaper === true;
        const r = await checkProduct(id, true, cheaper ? current.providerId : 0);
        if (!r.ok) return NextResponse.json({ error: r.reason ?? "Couldn't check the U.S. print shop." }, { status: 409, headers: noStore });
        return NextResponse.json({ title: current.title, from: current.providerName, printer: r.printer, options: r.options, optionsNow: current.samples.length, costs: r.costs,
          now: { low: Math.min(...current.samples.map(s => s.proposedRetailCents)), high: Math.max(...current.samples.map(s => s.proposedRetailCents)) },
          usLowest: { low: r.fromCents, high: r.toCents } }, { headers: noStore });
      }
      const done = await confirmProviderSwitch(id, current);
      clearExpansionPriceCache();
      return NextResponse.json({ success: true, ...done }, { headers: noStore });
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message.slice(0, 200) : "Something went wrong." }, { status: 500, headers: noStore });
    }
  }
  const [rows, hidden] = await Promise.all([expansionPrintShops(), hiddenProductIds().catch(() => new Set<number>())]);
  if (!rows.length) return NextResponse.json({ error: "The product list didn't load. Try again in a minute." }, { status: 503, headers: noStore });
  const { token } = getPrintifyConfig();
  const ids = [...new Set(rows.map(r => r.providerId))];
  const started = Date.now();
  let i = 0;
  async function worker() {
    while (i < ids.length && Date.now() - started < 45000) {
      const id = ids[i++];
      const c = countryCache.get(id);
      if (c && Date.now() - c.at < 6 * 3600_000) continue;
      try {
        const r = await fetch("https://api.printify.com/v1/catalog/print_providers/" + id + ".json",
          { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
        if (!r.ok) continue;
        const p = await r.json() as { title?: string; location?: { country?: string; region?: string; city?: string } };
        countryCache.set(id, { country: String(p.location?.country ?? "").toUpperCase(), name: String(p.title ?? ""), at: Date.now() });
      } catch { /* shown as unknown */ }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  const isUS = (c: string) => c === "US" || c === "USA" || c === "UNITED STATES";
  const products = rows.filter(r => !hidden.has(r.blueprintId) && !isHiddenTitle(r.title)).map(r => {
    const c = countryCache.get(r.providerId);
    return { blueprintId: r.blueprintId, title: r.title, category: r.category, printShop: c?.name || r.providerName || "Print shop " + r.providerId,
      country: c?.country ?? "", us: c ? isUS(c.country) : null };
  }).sort((a, b) => (a.us === b.us ? a.title.localeCompare(b.title) : a.us === false ? -1 : b.us === false ? 1 : a.us === null ? -1 : 1));
  return NextResponse.json({ products,
    counts: { total: products.length, us: products.filter(p => p.us === true).length, notUs: products.filter(p => p.us === false).length,
      unknown: products.filter(p => p.us === null).length } }, { headers: noStore });
}
