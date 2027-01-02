import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Owner-set customer prices for single options (Change prices tool,
 * 12/18). Applied on top of the saved price files wherever prices are read.
 * Never below cost + shipping + card fee (checked when saving). */
const BUCKET = "novea-private-pricing";
const PATH = "internal/owner-pricing/price-overrides.json";
export type PriceOverrides = { variants: Record<string, { retailCents: number; previousCents: number; title: string; option: string; at: string }> };
let cache: { until: number; v: PriceOverrides } | null = null;

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) throw new Error("Storage is not configured.");
  return createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
}
/** Owner 1/2 (Photo Keyring showed its old price): a failed read must never look like "no changed
 * prices". Only a real "no file yet" is empty; otherwise try again, then use the last good copy,
 * and if there is none, throw (so a save can't wipe the prices she already changed). */
let lastGood: PriceOverrides | null = null;
export async function readPriceOverrides(fresh = false): Promise<PriceOverrides> {
  if (!fresh && cache && Date.now() < cache.until) return cache.v;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return { variants: {} };
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise(r => setTimeout(r, 300 * attempt));
    try {
      const r = await fetch(url.replace(/\/$/, "") + "/storage/v1/object/authenticated/" + BUCKET + "/" +
        PATH.split("/").map(encodeURIComponent).join("/") + "?r=" + Date.now() + "-" + attempt,
        { headers: { apikey: service, Authorization: "Bearer " + service }, cache: "no-store", signal: AbortSignal.timeout(6000) });
      let v: PriceOverrides | null = null;
      if (r.ok) {
        const j = await r.json() as PriceOverrides;
        if (j && typeof j.variants === "object" && j.variants) v = j;
      } else if (r.status === 404 || (r.status === 400 && /not.?found/i.test(await r.text()))) v = { variants: {} };
      if (v) { lastGood = v; cache = { until: Date.now() + 20000, v }; return v; }
    } catch { /* try again */ }
  }
  // A fresh read is what a save builds on, so it must be the real current list.
  if (lastGood && !fresh) { cache = { until: Date.now() + 5000, v: lastGood }; return lastGood; }
  throw new Error("Your saved prices couldn't be read just now. Nothing was changed; try again in a minute.");
}
export async function savePriceOverrides(v: PriceOverrides) {
  const { error } = await admin().storage.from(BUCKET).upload(PATH,
    new Blob([JSON.stringify(v)], { type: "application/json" }),
    { upsert: true, cacheControl: "0", contentType: "application/json" });
  if (error) throw new Error("Could not save the new prices.");
  lastGood = v; cache = { until: Date.now() + 20000, v };
}
/** The override for one option, if it is a valid price. */
export function overrideCents(v: PriceOverrides, variantId: number): number | null {
  const o = v.variants[String(variantId)];
  return o && Number.isSafeInteger(o.retailCents) && o.retailCents >= 100 && o.retailCents % 100 === 99 ? o.retailCents : null;
}
