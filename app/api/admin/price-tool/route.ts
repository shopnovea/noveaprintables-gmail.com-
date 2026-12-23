import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { ownerPriceView, clearExpansionPriceCache, ownerPricedTitles, expansionEditorOptions } from "../../../../lib/novea-expansion-sale";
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

async function liveCosts(costRecordId: string | null): Promise<Map<number, number>> {
  const out = new Map<number, number>();
  if (!costRecordId || !/^\w{12,64}$/.test(costRecordId)) return out;
  try {
    const { token, shopId } = getPrintifyConfig();
    const r = await fetch(`https://api.printify.com/v1/shops/${shopId}/products/${costRecordId}.json`,
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!r.ok) return out;
    const p = await r.json() as { variants?: Array<{ id?: number; cost?: number }> };
    for (const v of p.variants ?? [])
      if (Number.isSafeInteger(v.id) && Number.isSafeInteger(v.cost) && (v.cost as number) > 0) out.set(v.id as number, v.cost as number);
  } catch { /* fall back to saved costs */ }
  return out;
}

async function view(title: string) {
  const v = await ownerPriceView(title);
  if (!v) return null;
  const costs = await liveCosts(v.hiddenCostRecordId);
  return {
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
  if (!(await ownerAuthorized(request)))
    return NextResponse.json({ error: "Sign in to NOVÉA Management first." }, { status: 401, headers: noStore });
  let body: { action?: unknown; title?: unknown; prices?: unknown } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  if (body.action === "list")
    return NextResponse.json({ titles: await ownerPricedTitles() }, { headers: noStore });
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
    const v = await view(title);
    if (!v) return NextResponse.json({ error: "This product's prices can't be changed here yet (it isn't on the newer price system)." }, { status: 404, headers: noStore });
    return NextResponse.json(v, { headers: noStore });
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
