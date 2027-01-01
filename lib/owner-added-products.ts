import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "./printify";
import { MAX_PRINTIFY_PAGES } from "./printify-page-limit";
import { TEMPLATE_IMAGE_NAME, internalTemplateImageBase64 } from "./printify-template-artwork";
import { NOV_PUBLIC_288_STYLES } from "./nov-public-288-styles";
import { NOV_LEGACY_STYLES } from "./nov-legacy-styles";

/**
 * Owner 12/24: "Add new products" in Management.
 * 1) check(id): find a U.S. printer for a Printify product, make (or reuse) the
 *    same hidden price-check copy older products use, and propose the lowest
 *    .99 price per option that keeps $5 profit (+$1 cushion) after cost, U.S.
 *    shipping and the card fee. Saved as PENDING; nothing shows in the shop.
 * 2) add(ids): only owner-ticked, pending products move to the owner-added
 *    file the shop and checkout read, and get their checkout registration.
 * Never charges, orders or prints anything.
 */
const BUCKET = "novea-private-pricing";
export const OWNER_ADDED_PATH = "internal/owner-pricing/owner-added.json";
export const OWNER_ADDED_KIND = "NOVEA_OWNER_ADDED";
const PENDING_PATH = "internal/owner-pricing/owner-added-pending.json";
/** Owner 12/31: moving a shop product to a U.S. print shop (checked first, then confirmed). */
const SWITCH_PENDING_PATH = "internal/owner-pricing/provider-switch-pending.json";
export const PROVIDER_SWITCH_PATH = "internal/owner-pricing/provider-switches.json";
const PREFIX = "NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
const PLACEHOLDER_RETAIL = 19999;
const MARGIN = 500, CUSHION = 100;
const SELLER_PRODUCT_ID = "7967c4b3-75ce-47a5-b21d-263c6298d794";

type Sample = { variantId: number; option: string; manufacturingCostCents: number; basicUSShippingCents: number;
  basicShippingMethod: "economy" | "standard"; proposedRetailCents: number; modeledContributionCents: number;
  printPosition: string; printWidth: number; printHeight: number; decorationMethod?: string | null };
export type Review = { blueprintId: number; title: string; providerId: number; providerName: string; status: string;
  hiddenCostRecordId: string; samples: Sample[] };
export type Style = { blueprintId: number; title: string; category: string; brand: string; image: string };
type FileShape = { kind: string; checkoutApproved: false; items: Style[]; priceReviews: Record<string, Review> };
export type CheckResult = { blueprintId: number; title: string; ok: boolean; reason?: string; image?: string;
  category?: string; printer?: string; options?: number; fromCents?: number; toCents?: number; alreadyAdded?: boolean;
  costs?: { low: number; high: number; ship: number } };

const n = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw Error("Storage is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function readFile(path: string): Promise<FileShape | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const safe = path.split("/").map(encodeURIComponent).join("/");
  try {
    const r = await fetch(url.replace(/\/$/, "") + "/storage/v1/object/authenticated/" + BUCKET + "/" + safe +
      "?r=" + Date.now() + "-" + Math.random().toString(36).slice(2),
      { headers: { apikey: key, Authorization: "Bearer " + key, "Cache-Control": "no-cache" }, cache: "no-store", signal: AbortSignal.timeout(14000) });
    if (r.status === 400 || r.status === 404) return null;
    if (!r.ok) throw Error("read " + r.status);
    const j = await r.json() as FileShape;
    return j && Array.isArray(j.items) && j.priceReviews ? j : null;
  } catch (e) { throw e instanceof Error ? e : Error("read failed"); }
}
async function writeFile(path: string, data: FileShape) {
  const { error } = await admin().storage.from(BUCKET).upload(path,
    new Blob([JSON.stringify(data)], { type: "application/json" }), { upsert: true, cacheControl: "0", contentType: "application/json" });
  if (error) throw Error("Could not save the product list.");
}
const empty = (): FileShape => ({ kind: OWNER_ADDED_KIND, checkoutApproved: false, items: [], priceReviews: {} });

async function printify<T>(path: string): Promise<T> {
  const { token } = getPrintifyConfig();
  let last = "Printify timed out.";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("https://api.printify.com" + path, { headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        cache: "no-store", signal: AbortSignal.timeout(18000) });
      if (r.ok) return await r.json() as T;
      // Say which step failed, so a stuck product can be fixed (owner 12/24).
      const step = /\/uploads/.test(path) ? "picture library" : /\/shops\/\d+\/products\/\w+\.json/.test(path) ? "hidden price check"
        : /\/shops\/\d+\/products\.json/.test(path) ? "your Printify product list" : /shipping/.test(path) ? "shipping prices"
        : /variants/.test(path) ? "options" : /print_providers\/\d+\.json/.test(path) ? "printer details"
        : /print_providers\.json/.test(path) ? "printers" : "product info";
      last = "Printify said HTTP " + r.status + " (" + step + ")";
      if (![429, 500, 502, 503, 504].includes(r.status)) break;
    } catch (e) { last = e instanceof Error ? e.message : last; }
    await new Promise(res => setTimeout(res, 900));
  }
  throw Error(last);
}

/** Products the owner added, newest first (the list keeps adding order). */
export async function ownerAddedNewestFirst(): Promise<number[]> {
  const added = await readFile(OWNER_ADDED_PATH).catch(() => null);
  return (added?.items ?? []).map(s => s.blueprintId).reverse();
}

export function guessCategory(title: string): string {
  const t = title.toLowerCase();
  if (/necklace|bracelet|earring|pendant|charm|cufflink|\bring\b(?!-spun)|jewel|anklet|locket|keychain|key ring/.test(t)) return "Accessories";
  if (/\bpet\b|\bdog\b|\bcat\b|collar|leash|bandana/.test(t)) return "Pet Accessories";
  if (/baby|infant|toddler|kids|youth|onesie|bodysuit/.test(t)) return "Baby & Kids";
  if (/sneaker|shoe|sandal|slide|tee|shirt|hoodie|sweatshirt|jacket|hat|cap|beanie|sock|legging|shorts|pullover|quarter-zip|1\/4-zip|\bvest\b|sweater|polo|crewneck|jogger|sweatpant|windbreaker|anorak|\btank\b|dress|skirt/.test(t)) return "Clothing";
  if (/mug|tumbler|bottle|glass|cup|stein|flask/.test(t)) return "Drinkware";
  if (/cutting board|apron|coaster|placemat|napkin|tray|kitchen|oven/.test(t)) return "Kitchen & Dining";
  // Owner 12/28: "pillowcase" went to Phone Cases and "canvas pillowcase" to
  // Wall Art. Pillows, blankets and the like are checked first now.
  if (/blanket|pillow|rug|towel|curtain|\bmats?\b|candle holder|ornament|decor/.test(t)) return "Home Decor";
  if (/puzzle|game|playing card/.test(t)) return "Games & Gifts";
  if (/tote|bag|pouch|backpack|duffel|wallet|purse/.test(t)) return "Tote Bags";
  if (/poster|canvas|print|frame|tapestry|wall/.test(t)) return "Wall Art & Posters";
  if (/journal|notebook|calendar|planner|card|sticker/.test(t)) return "Journals & Notebooks";
  if (/phone|\bcases?\b|airpod|mouse pad|laptop/.test(t)) return "Phone Cases & Accessories";
  return "Other Gifts";
}
function minRetail(cost: number, ship: number): number | null {
  for (let dollars = 1; dollars <= 499; dollars++) {
    const retail = dollars * 100 - 1, fee = Math.ceil(retail * 0.029) + 30;
    if (retail - cost - ship - fee - CUSHION >= MARGIN) return retail;
  }
  return null;
}

let artworkId: string | null = null;
async function internalArtwork(): Promise<string> {
  if (artworkId) return artworkId;
  for (let page = 1; page <= MAX_PRINTIFY_PAGES; page++) {
    const r = await printify<{ data?: Array<{ id?: string; file_name?: string; mime_type?: string; width?: number; height?: number }>; last_page?: number }>(
      "/v1/uploads.json?page=" + page + "&limit=50");
    const hit = r.data?.find(x => x.file_name === TEMPLATE_IMAGE_NAME && x.mime_type === "image/png" && x.width === 1536 && x.height === 1536 && typeof x.id === "string");
    if (hit?.id) { artworkId = hit.id; return hit.id; }
    if (!n(r.last_page) || page >= r.last_page) break;
  }
  const { token } = getPrintifyConfig();
  const r = await fetch("https://api.printify.com/v1/uploads/images.json", { method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ file_name: TEMPLATE_IMAGE_NAME, contents: internalTemplateImageBase64() }), cache: "no-store", signal: AbortSignal.timeout(28000) });
  if (!r.ok) throw Error("Printify refused the hidden price-check picture.");
  const img = await r.json() as { id?: string };
  if (!img.id) throw Error("Printify didn't return the hidden price-check picture.");
  artworkId = img.id; return img.id;
}
type ShopProduct = { id?: string; title?: string; visible?: boolean; blueprint_id?: number; print_provider_id?: number;
  variants?: Array<{ id: number; cost?: number; is_enabled?: boolean; is_available?: boolean }> };
/** Owner 12/24: Printify's product list answers HTTP 500 for big pages of
 * this large shop, so read small pages. If the list still can't be read,
 * return null ("unknown") and the caller relies on its own saved record. */
async function findRecord(prefix: string): Promise<ShopProduct[] | null> {
  const { shopId } = getPrintifyConfig();
  for (const limit of [20, 10]) {
    try {
      const out: ShopProduct[] = [];
      for (let page = 1; page <= MAX_PRINTIFY_PAGES * 5; page++) {
        const r = await printify<{ data?: ShopProduct[]; last_page?: number }>("/v1/shops/" + shopId + "/products.json?page=" + page + "&limit=" + limit);
        if (!Array.isArray(r.data)) throw Error("bad page");
        out.push(...r.data.filter(p => p.title?.startsWith(prefix)));
        if (!n(r.last_page) || page >= r.last_page) break;
      }
      return out;
    } catch { /* try smaller pages */ }
  }
  return null;
}

function onSiteAlready(id: number, title: string): boolean {
  const t = title.trim().toLowerCase();
  return [...NOV_PUBLIC_288_STYLES, ...NOV_LEGACY_STYLES].some(s => s.blueprintId === id || s.title.trim().toLowerCase() === t);
}

/** One product: printer, hidden price check, proposed prices → saved as pending. */
/** notProvider (owner 1/1, onesie): looking for a cheaper print shop, so skip the one in use now
 *  and Printify Choice (99), where the actual printer isn't known. */
export async function checkProduct(id: number, switching = false, notProvider = 0): Promise<CheckResult> {
  const PENDING = switching ? SWITCH_PENDING_PATH : PENDING_PATH;
  const info = await printify<{ id?: number; title?: string; brand?: string; images?: string[] }>("/v1/catalog/blueprints/" + id + ".json");
  const title = (info.title ?? "").trim().slice(0, 130);
  if (!title) return { blueprintId: id, title: "#" + id, ok: false, reason: "Printify has no product with that number." };
  const base = { blueprintId: id, title };
  if (!switching) {
    if (onSiteAlready(id, title)) return { ...base, ok: false, reason: "Already in your shop." };
    const added = await readFile(OWNER_ADDED_PATH).catch(() => null);
    if (added?.items.some(s => s.blueprintId === id)) return { ...base, ok: false, alreadyAdded: true, reason: "Already added." };
  }

  const providers = (await printify<Array<{ id?: number; title?: string }>>("/v1/catalog/blueprints/" + id + "/print_providers.json"))
    .filter(p => n(p.id) && (p.id as number) > 0 && (!notProvider || (p.id !== notProvider && p.id !== 99)));
  let best: { providerId: number; name: string; selected: Array<{ id: number; title: string; area: { position: string; width: number; height: number; decoration_method?: string }; ship: { method: "economy" | "standard"; cost: number } }> } | null = null;
  for (const p of providers) {
    const detail = await printify<{ id?: number; title?: string; location?: { country?: string } }>("/v1/catalog/print_providers/" + p.id + ".json").catch(() => null);
    if (!detail || detail.id !== p.id || String(detail.location?.country ?? "").toUpperCase() !== "US") continue;
    const prefix = "/catalog/blueprints/" + id + "/print_providers/" + p.id;
    let raw, methods;
    try { [raw, methods] = await Promise.all([
      printify<Array<{ id?: number; title?: string; is_available?: boolean; placeholders?: Array<{ position?: string; width?: number; height?: number; decoration_method?: string }> }> | { variants?: Array<{ id?: number; title?: string; is_available?: boolean; placeholders?: Array<{ position?: string; width?: number; height?: number; decoration_method?: string }> }> }>("/v1" + prefix + "/variants.json"),
      printify<{ data?: Array<{ attributes?: { name?: string } }> }>("/v2" + prefix + "/shipping.json").catch(() => ({ data: [] })),
    ]); } catch { continue; } // this printer's options didn't load; try the next one
    const variants = Array.isArray(raw) ? raw : raw.variants ?? [];
    const have = new Set((methods.data ?? []).map(m => m.attributes?.name));
    const ship = new Map<number, { method: "economy" | "standard"; cost: number }>();
    for (const method of ["economy", "standard"] as const) {
      if (!have.has(method)) continue;
      const rates = await printify<{ data?: Array<{ attributes?: { shippingType?: string; variantId?: number; country?: { code?: string }; shippingCost?: { firstItem?: { currency?: string; amount?: number } } } }> }>(
        "/v2" + prefix + "/shipping/" + method + ".json").catch(() => ({ data: [] }));
      for (const row of rates.data ?? []) {
        const a = row.attributes, v = a?.variantId, price = a?.shippingCost?.firstItem;
        if (a?.shippingType !== method || a.country?.code !== "US" || !n(v) || !n(price?.amount) || price?.currency !== "USD") continue;
        const prev = ship.get(v);
        if (!prev || (method === "economy" && prev.method === "standard")) ship.set(v, { method, cost: price.amount });
        else if (prev.method === method) ship.set(v, { method, cost: Math.max(prev.cost, price.amount) });
      }
    }
    const selected = variants.flatMap(v => {
      if (!n(v.id) || v.id < 1 || v.is_available === false) return [];
      const area = v.placeholders?.find(a => typeof a.position === "string" && /^[a-z_]+$/.test(a.position) && n(a.width) && a.width >= 100 && n(a.height) && a.height >= 100);
      const s = ship.get(v.id);
      if (!area || !s) return [];
      return [{ id: v.id, title: v.title ?? "Option", area: { position: area.position!, width: area.width!, height: area.height!,
        ...(area.decoration_method ? { decoration_method: area.decoration_method } : {}) }, ship: s }];
    }).slice(0, 100);
    if (selected.length && (!best || selected.length > best.selected.length)) best = { providerId: p.id as number, name: detail.title ?? "U.S. printer", selected };
    if (best && best.selected.length >= 10) break; // good enough: stop at the first well-stocked U.S. printer
  }
  if (!best) return { ...base, ok: false, reason: notProvider ? "No other U.S. print company makes this one." : "No U.S. printer with U.S. shipping for this one." };

  const { shopId, token } = getPrintifyConfig();
  const prefix = PREFIX + id + "-" + best.providerId + " — ";
  // A record this tool made before (saved with the pending check) is reused
  // first, so a retry never makes a second copy.
  const pendingBefore = await readFile(PENDING).catch(() => null);
  const savedId = pendingBefore?.priceReviews[String(id)]?.providerId === best.providerId ? pendingBefore.priceReviews[String(id)]?.hiddenCostRecordId : undefined;
  let record: ShopProduct | undefined;
  if (savedId) record = await printify<ShopProduct>("/v1/shops/" + shopId + "/products/" + savedId + ".json").catch(() => undefined);
  if (!record) {
    const found = await findRecord(prefix);
    if (found && found.length > 1) return { ...base, ok: false, reason: "More than one hidden price check exists; ask Claude." };
    record = found?.[0];
  }
  if (record && (record.visible !== false || record.blueprint_id !== id || record.print_provider_id !== best.providerId))
    return { ...base, ok: false, reason: "The hidden price check didn't pass its safety check; ask Claude." };
  if (!record) {
    const img = await internalArtwork();
    const groups = new Map<string, typeof best.selected>();
    for (const v of best.selected) { const k = JSON.stringify(v.area); groups.set(k, [...(groups.get(k) ?? []), v]); }
    const payload = { title: prefix + title, visible: false,
      description: "NOVÉA PRIVATE MANUFACTURING COST REVIEW ONLY. DO NOT PUBLISH OR PRINT. NEVER CUSTOMER ARTWORK. PLACEHOLDER RETAIL IS NOT A CUSTOMER PRICE.",
      blueprint_id: id, print_provider_id: best.providerId,
      variants: best.selected.map(v => ({ id: v.id, price: PLACEHOLDER_RETAIL, is_enabled: true })),
      print_areas: [...groups.values()].map(g => ({ variant_ids: g.map(v => v.id),
        placeholders: [{ position: g[0].area.position, ...(g[0].area.decoration_method ? { decoration_method: g[0].area.decoration_method } : {}),
          images: [{ id: img, x: 0.5, y: 0.5, scale: 1, angle: 0 }] }] })) };
    let r: Response;
    try {
      r = await fetch("https://api.printify.com/v1/shops/" + shopId + "/products.json", { method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store", signal: AbortSignal.timeout(32000) });
    } catch { return { ...base, ok: false, reason: "Printify didn't answer in time. Wait a minute, then check this one again (it won't make a duplicate)." }; }
    if (!r.ok) return { ...base, ok: false, reason: "Printify declined the hidden price check (HTTP " + r.status + ")." };
    record = await r.json() as ShopProduct;
    if (!record.id || record.visible !== false) return { ...base, ok: false, reason: "Printify returned something unexpected; ask Claude." };
  }
  // Remember this record right away, so a retry reuses it (no second copy).
  if (record.id && record.id !== savedId) {
    const p = (await readFile(PENDING).catch(() => null)) ?? { ...empty(), kind: "NOVEA_OWNER_ADDED_PENDING" };
    if (!p.priceReviews[String(id)] || p.priceReviews[String(id)].hiddenCostRecordId !== record.id) {
      p.priceReviews[String(id)] = { blueprintId: id, title, providerId: best.providerId, providerName: best.name,
        status: "COST_PENDING", hiddenCostRecordId: record.id, samples: [] };
      await writeFile(PENDING, p);
    }
  }
  if (!record.variants?.some(v => n(v.cost) && (v.cost as number) > 0) && record.id)
    record = await printify<ShopProduct>("/v1/shops/" + shopId + "/products/" + record.id + ".json").catch(() => record!);

  const samples: Sample[] = best.selected.flatMap(o => {
    const v = record!.variants?.find(x => x.id === o.id && x.is_enabled === true && x.is_available !== false);
    if (!v || !n(v.cost) || v.cost < 1) return [];
    const retail = minRetail(v.cost, o.ship.cost);
    if (retail === null) return [];
    const fee = Math.ceil(retail * 0.029) + 30;
    return [{ variantId: o.id, option: o.title, manufacturingCostCents: v.cost, basicUSShippingCents: o.ship.cost,
      basicShippingMethod: o.ship.method, proposedRetailCents: retail, modeledContributionCents: retail - v.cost - o.ship.cost - fee - CUSHION,
      printPosition: o.area.position, printWidth: o.area.width, printHeight: o.area.height, decorationMethod: o.area.decoration_method ?? null }];
  });
  if (!samples.length) return { ...base, ok: false, reason: "Printify didn't give a cost yet. Try this one again in a few minutes." };

  const image = (info.images ?? []).find(u => /^https:\/\/images\.printify\.com\//.test(u)) ?? "";
  const style: Style = { blueprintId: id, title, category: guessCategory(title), brand: (info.brand ?? "").slice(0, 90), image };
  const review: Review = { blueprintId: id, title, providerId: best.providerId, providerName: best.name,
    status: "PRICE_PROPOSAL_READY", hiddenCostRecordId: record.id!, samples };
  const pending = (await readFile(PENDING)) ?? { ...empty(), kind: "NOVEA_OWNER_ADDED_PENDING" };
  pending.items = [...pending.items.filter(s => s.blueprintId !== id), style];
  pending.priceReviews[String(id)] = review;
  await writeFile(PENDING, pending);
  const prices = samples.map(s => s.proposedRetailCents);
  return { ...base, ok: true, image, category: style.category, printer: best.name, options: samples.length,
    fromCents: Math.min(...prices), toCents: Math.max(...prices),
    costs: { low: Math.min(...samples.map(s => s.manufacturingCostCents)), high: Math.max(...samples.map(s => s.manufacturingCostCents)),
      ship: Math.max(...samples.map(s => s.basicUSShippingCents)) } };
}

/** Owner-ticked pending products → shop + checkout registration. */
export async function addProducts(ids: number[]): Promise<{ added: string[]; skipped: string[] }> {
  const pending = await readFile(PENDING_PATH);
  if (!pending) throw Error("Check the products first.");
  const live = (await readFile(OWNER_ADDED_PATH)) ?? empty();
  const db = admin();
  const { data: seller } = await db.from("products").select("seller_id").eq("id", SELLER_PRODUCT_ID).single();
  const sellerId = (seller as { seller_id?: string } | null)?.seller_id;
  if (!sellerId) throw Error("Store setup is missing.");
  const added: string[] = [], skipped: string[] = [];
  for (const id of ids) {
    const style = pending.items.find(s => s.blueprintId === id), review = pending.priceReviews[String(id)];
    if (!style || !review || review.status !== "PRICE_PROPOSAL_READY" || !review.samples.length) { skipped.push("#" + id + " (check it first)"); continue; }
    if (live.items.some(s => s.blueprintId === id || s.title.toLowerCase() === style.title.toLowerCase())) { skipped.push(style.title + " (already added)"); continue; }
    const priceCents = Math.min(...review.samples.map(s => s.proposedRetailCents - s.basicUSShippingCents));
    const { data: rows, error } = await db.from("products").select("id,price,status").eq("seller_id", sellerId).eq("title", style.title);
    if (error || (rows?.length ?? 0) > 1) { skipped.push(style.title + " (name already used)"); continue; }
    if (!rows?.length) {
      const { error: insertError } = await db.from("products").insert({ seller_id: sellerId, title: style.title, category: style.category,
        price: Math.max(1, priceCents / 100), status: "active" });
      if (insertError) { skipped.push(style.title + " (couldn't register)"); continue; }
    } else if (rows[0].status !== "active") {
      await db.from("products").update({ status: "active" }).eq("id", rows[0].id);
    }
    live.items.push(style); live.priceReviews[String(id)] = review; added.push(style.title);
  }
  if (added.length) await writeFile(OWNER_ADDED_PATH, live);
  return { added, skipped };
}


/** Owner 12/31: confirm moving a shop product to the U.S. print shop checked above.
 *  Customer prices stay the same for every option that still makes $5 profit; an option
 *  that wouldn't is raised to the lowest .99 price that does (listed in "raised").
 *  The old checkout registration keeps working (registeredBasePriceCents). */
export async function confirmProviderSwitch(id: number, current: { title: string; samples: Array<{ option: string; proposedRetailCents: number }>; minBase: number | null }):
  Promise<{ title: string; printer: string; kept: number; raised: Array<{ option: string; from: number; to: number }>; added: number }> {
  const pending = await readFile(SWITCH_PENDING_PATH);
  const review = pending?.priceReviews[String(id)];
  if (!review || review.status !== "PRICE_PROPOSAL_READY" || !review.samples.length) throw Error("Check the U.S. print shop first.");
  // Owner 12/31: Printify's name can differ from the shop's name (Pewter Snowflake); the shop's name stays.
  if (review.blueprintId !== id) throw Error("That's a different product; ask Claude.");
  const norm = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
  const old = new Map(current.samples.map(s => [norm(s.option), s.proposedRetailCents]));
  const raised: Array<{ option: string; from: number; to: number }> = [];
  let kept = 0, added = 0;
  const samples = review.samples.map(s => {
    const was = old.get(norm(s.option));
    if (was === undefined) { added++; return s; }
    if (was >= s.proposedRetailCents) {
      kept++;
      const fee = Math.ceil(was * 0.029) + 30;
      return { ...s, proposedRetailCents: was, modeledContributionCents: was - s.manufacturingCostCents - s.basicUSShippingCents - fee - CUSHION };
    }
    raised.push({ option: s.option, from: was, to: s.proposedRetailCents });
    return s;
  });
  const live = (await readFile(PROVIDER_SWITCH_PATH).catch(() => null)) ?? { ...empty(), kind: "NOVEA_PROVIDER_SWITCHES" };
  const final = { ...review, title: current.title, samples, ...(current.minBase ? { registeredBasePriceCents: current.minBase } : {}) } as Review & { registeredBasePriceCents?: number };
  live.priceReviews[String(id)] = final;
  live.items = live.items.filter(x => x.blueprintId !== id);
  await writeFile(PROVIDER_SWITCH_PATH, live);
  return { title: current.title, printer: review.providerName, kept, raised, added };
}
