import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { ownerPriceView, clearExpansionPriceCache, ownerPricedTitles, expansionEditorOptions, ownerHiddenPricedTitles } from "../../../../lib/novea-expansion-sale";
import { readAutoHidden } from "../../../../lib/auto-hidden";
import { readHiddenPhotos } from "../../../../lib/hidden-photos";
import { readPriceOverrides, savePriceOverrides } from "../../../../lib/price-overrides";

/** Owner "Change prices" tool. load: one product's options with Printify's
 * CURRENT cost, saved U.S. shipping, price and profit. save: new prices for
 * chosen options (.99 only, never below cost + shipping + card fee).
 * No orders, charges, Printify changes or supplier changes. */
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
const fee = (price: number) => Math.ceil(price * 0.029) + 30;

type CostRecord = { id?: string; title?: string; visible?: boolean; print_provider_id?: number;
  variants?: Array<{ id?: number; cost?: number; price?: number; is_enabled?: boolean }>;
  print_areas?: Array<{ variant_ids?: number[]; background?: string;
    placeholders?: Array<{ position?: string; decoration_method?: string; images?: Array<{ id?: string; x?: number; y?: number; scale?: number; angle?: number }> }> }> };
const COST_PREFIX = "NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
async function readRecord(id: string | null): Promise<CostRecord | null> {
  if (!id || !/^\w{12,64}$/.test(id)) return null;
  try {
    const { token, shopId } = getPrintifyConfig();
    const r = await fetch(`https://api.printify.com/v1/shops/${shopId}/products/${id}.json`,
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    return r.ok ? await r.json() as CostRecord : null;
  } catch { return null; } // fall back to saved costs
}
const costsOf = (p: CostRecord | null) => {
  const out = new Map<number, number>();
  for (const v of p?.variants ?? [])
    if (Number.isSafeInteger(v.id) && Number.isSafeInteger(v.cost) && (v.cost as number) > 0) out.set(v.id as number, v.cost as number);
  return out;
};
/** Owner 1/1 (onesie): the print spots the hidden cost check is priced with. More than one makes
 *  the cost look higher than an ordinary one-spot order. */
const spotsOf = (p: CostRecord | null) => [...new Set((p?.print_areas ?? []).flatMap(a => (a.placeholders ?? [])
  .filter(x => (x.images ?? []).length > 0).map(x => String(x.position ?? ""))))].filter(Boolean);
// Clothes print the customer's design on one main spot; other products can repeat it on both sides.
const isGarment = (t: string) => /\b(?:tee|t-shirt|shirt|hoodie|polo|jersey|sweatshirt|sweater|tank|bodysuit|onesie|raglan|pullover|jacket|vest|shorts|pants|joggers?|leggings|sweatpants|crewneck)\b/i.test(t);
/** The one spot orders print: every option must agree, and every print group must have it. */
function mainSpot(p: CostRecord | null, saved: Array<string | null>): string | null {
  const groups = (p?.print_areas ?? []).filter(g => (g.placeholders ?? []).some(x => (x.images ?? []).length));
  const want = new Set(saved.map(s => s ?? "front"));
  if (!groups.length || want.size !== 1) return null;
  const spot = [...want][0];
  return groups.every(g => (g.placeholders ?? []).some(x => x.position === spot && (x.images ?? []).length > 0)) ? spot : null;
}
const printerNames = new Map<number, string>(); // the full price list asks for the same few companies many times
async function printerName(id: number): Promise<string> {
  const known = printerNames.get(id);
  if (known) return known;
  try {
    const { token } = getPrintifyConfig();
    const r = await fetch("https://api.printify.com/v1/catalog/print_providers/" + id + ".json",
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    const name = r.ok ? String((await r.json() as { title?: string }).title ?? "") : "";
    if (name) printerNames.set(id, name);
    return name;
  } catch { return ""; }
}

async function view(title: string) {
  const v = await ownerPriceView(title);
  if (!v) return null;
  const [record, printer] = await Promise.all([readRecord(v.hiddenCostRecordId), printerName(v.providerId)]);
  const costs = costsOf(record), spots = spotsOf(record);
  return {
    blueprintId: v.blueprintId, printer, spots,
    canPriceOneSpot: spots.length > 1 && isGarment(v.title) && !!mainSpot(record, v.samples.map(s => s.printPosition)),
    title: v.title, liveCosts: costs.size > 0,
    options: v.samples.map(s => {
      const cost = costs.get(s.variantId) ?? s.savedCostCents;
      return { variantId: s.variantId, option: s.option, priceCents: s.retailCents,
        costCents: cost, costIsLive: costs.has(s.variantId), shippingCents: s.shippingCents,
        shopperPaysShipping: s.shopperPaysShipping,
        // Rugs (owner 12/23): the shopper pays shipping, so it isn't taken from profit.
        profitCents: s.shopperPaysShipping
          ? s.retailCents - cost - fee(s.retailCents + s.shippingCents)
          : s.retailCents - cost - s.shippingCents - fee(s.retailCents) };
    }),
  };
}

export async function POST(request: Request) {
  try { return await handle(request); }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message.slice(0, 200) : "Something went wrong." }, { status: 503, headers: noStore }); }
}
async function handle(request: Request) {
  if (!(await ownerAuthorized(request)))
    return NextResponse.json({ error: "Sign in to NOVÉA Management first." }, { status: 401, headers: noStore });
  let body: { action?: unknown; title?: unknown; prices?: unknown } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  if (body.action === "list") {
    const [titles, mine, auto] = await Promise.all([ownerPricedTitles(), readHiddenPhotos().catch(() => null), readAutoHidden()]);
    const hidden = await ownerHiddenPricedTitles(new Set(Object.keys(mine?.products ?? {}).map(Number)), new Set(Object.keys(auto.ids).map(Number)));
    return NextResponse.json({ titles, hidden }, { headers: noStore });
  }
  const title = typeof body.title === "string" ? body.title.slice(0, 200) : "";
  if (!title) return NextResponse.json({ error: "Choose a product." }, { status: 400, headers: noStore });

  if (body.action === "spot") {
    // Read-only: where this product's orders print (same rule checkout uses).
    const v = await ownerPriceView(title);
    if (!v) return NextResponse.json({ positions: [] }, { headers: noStore });
    const opts = await expansionEditorOptions(v.blueprintId).catch(() => []);
    return NextResponse.json({ positions: [...new Set(opts.map(o => o.position))] }, { headers: noStore });
  }
  if (body.action === "load") {
    // "Update" on the price list (owner 1/2): a price saved seconds ago must show, even when
    // another copy of the server saved it and this one still remembers the old one.
    if ((body as { fresh?: unknown }).fresh === true) { await readPriceOverrides(true); clearExpansionPriceCache(); }
    const v = await view(title);
    if (!v) return NextResponse.json({ error: "This product's prices can't be changed here yet (it isn't on the newer price system)." }, { status: 404, headers: noStore });
    return NextResponse.json(v, { headers: noStore });
  }

  if (body.action === "oneSpot") {
    // Re-price the HIDDEN cost check with only the spot orders really print. Never published,
    // ordered or charged, and customer prices stay the same.
    const v = await ownerPriceView(title);
    const record = await readRecord(v?.hiddenCostRecordId ?? null);
    if (!v || !record) return NextResponse.json({ error: "Printify didn't answer. Try again in a minute." }, { status: 503, headers: noStore });
    const spot = mainSpot(record, v.samples.map(s => s.printPosition));
    if (record.visible !== false || record.print_provider_id !== v.providerId || !record.title?.startsWith(COST_PREFIX) ||
        !isGarment(v.title) || !spot || spotsOf(record).length < 2)
      return NextResponse.json({ error: "This one can't be re-priced here; ask Claude." }, { status: 409, headers: noStore });
    const before = costsOf(record);
    const { token, shopId } = getPrintifyConfig();
    const put = await fetch(`https://api.printify.com/v1/shops/${shopId}/products/${record.id}.json`, { method: "PUT",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, cache: "no-store", signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        variants: (record.variants ?? []).map(x => ({ id: x.id, price: Number.isSafeInteger(x.price) && (x.price as number) > 0 ? x.price : 19999, is_enabled: x.is_enabled === true })),
        print_areas: (record.print_areas ?? []).map(g => ({ variant_ids: g.variant_ids, ...(typeof g.background === "string" ? { background: g.background } : {}),
          placeholders: (g.placeholders ?? []).filter(x => x.position === spot).map(x => ({ position: x.position,
            ...(x.decoration_method ? { decoration_method: x.decoration_method } : {}),
            images: (x.images ?? []).map(im => ({ id: im.id, x: im.x, y: im.y, scale: im.scale, angle: im.angle })) })) })) }) }).catch(() => null);
    if (!put?.ok) return NextResponse.json({ error: "Printify didn't accept the change" + (put ? " (HTTP " + put.status + ")" : "") + ". Nothing in your shop changed." }, { status: 502, headers: noStore });
    const after = await view(title);
    const ids = (after?.options ?? []).filter(o => o.costIsLive && before.has(o.variantId));
    const top = (f: (id: number) => number) => ids.length ? Math.max(...ids.map(o => f(o.variantId))) : null;
    return NextResponse.json({ ok: true, spot, beforeCents: top(id => before.get(id)!),
      afterCents: top(id => ids.find(o => o.variantId === id)!.costCents), ...after }, { headers: noStore });
  }

  if (body.action === "save" && body.prices && typeof body.prices === "object") {
    const current = await view(title);
    if (!current) return NextResponse.json({ error: "Product not found." }, { status: 404, headers: noStore });
    const byId = new Map(current.options.map(o => [o.variantId, o]));
    const overrides = await readPriceOverrides(true);
    const changed: string[] = [];
    for (const [idText, raw] of Object.entries(body.prices as Record<string, unknown>)) {
      const id = Number(idText), o = byId.get(id);
      if (!o) return NextResponse.json({ error: "Unknown option." }, { status: 400, headers: noStore });
      if (typeof raw !== "number" || !Number.isSafeInteger(raw) || raw < 199 || raw > 99999 || raw % 100 !== 99)
        return NextResponse.json({ error: o.option + ": prices must end in .99." }, { status: 400, headers: noStore });
      if ((o.shopperPaysShipping ? raw - o.costCents - fee(raw + o.shippingCents) : raw - o.costCents - o.shippingCents - fee(raw)) < 0)
        return NextResponse.json({ error: o.option + ": $" + (raw / 100).toFixed(2) + " would lose money (Printify $" +
          (o.costCents / 100).toFixed(2) + " + shipping $" + (o.shippingCents / 100).toFixed(2) + " + card fee)." }, { status: 400, headers: noStore });
      if (raw === o.priceCents) continue;
      const prev = overrides.variants[String(id)]?.previousCents ?? o.priceCents;
      overrides.variants[String(id)] = { retailCents: raw, previousCents: prev, title: current.title, option: o.option, at: new Date().toISOString() };
      changed.push(o.option + " → $" + (raw / 100).toFixed(2));
    }
    if (changed.length) { await savePriceOverrides(overrides); clearExpansionPriceCache(); }
    const after = await view(title);
    return NextResponse.json({ ok: true, changed, ...after }, { headers: noStore });
  }
  return NextResponse.json({ error: "Unknown request." }, { status: 400, headers: noStore });
}
