import "server-only";
import { createClient } from "@supabase/supabase-js";
import { photoKey } from "./photo-key";

/** Photos the owner hid from the shop (display only: products, prices,
 * options and checkout are never touched). Saved privately. */
const BUCKET = "novea-private-pricing";
const PATH = "internal/owner-pricing/hidden-photos.json";
export type HiddenPhotos = { photos: Record<string, { url: string; title: string; at: string }>;
  /** Owner's chosen first photo per product title (display only). */
  first?: Record<string, { url: string; at: string }>;
  /** Products whose per-color photos the owner turned off (display only). */
  noColorPhotos?: Record<string, string>;
  /** Products the owner hid from the shop, by product number (display + sale). */
  products?: Record<string, { title: string; at: string }> };

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) throw new Error("Storage is not configured.");
  return createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function readHiddenPhotos(): Promise<HiddenPhotos> {
  const parse = (t: string): HiddenPhotos => {
    const j = JSON.parse(t) as HiddenPhotos;
    return j && typeof j.photos === "object" && j.photos ? j : { photos: {} };
  };
  // Owner 12/23: a plain download can come back stale for a short while
  // (cached copy), so read a fresh copy first and fall back to the download.
  try {
    const { data: signed } = await admin().storage.from(BUCKET).createSignedUrl(PATH, 60);
    if (signed?.signedUrl) {
      const r = await fetch(signed.signedUrl + "&fresh=" + Date.now(), { cache: "no-store" });
      if (r.ok) return parse(await r.text());
      if (r.status === 400 || r.status === 404) return { photos: {} };
    }
  } catch { /* fall back */ }
  try {
    const { data } = await admin().storage.from(BUCKET).download(PATH);
    if (!data) return { photos: {} };
    return parse(await data.text());
  } catch { return { photos: {} }; }
}
async function save(v: HiddenPhotos) {
  const { error } = await admin().storage.from(BUCKET).upload(PATH,
    new Blob([JSON.stringify(v)], { type: "application/json" }),
    { upsert: true, cacheControl: "0", contentType: "application/json" });
  if (error) throw new Error("Could not save the hidden photo list.");
}
/** One change at a time, and check it stuck (a hide tapped while another
 * was saving used to overwrite it — owner 12/23: 16 hidden, only 1 kept). */
let chain: Promise<unknown> = Promise.resolve();
function change(apply: (v: HiddenPhotos) => void, stuck: (v: HiddenPhotos) => boolean): Promise<HiddenPhotos> {
  const run = async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const v = await readHiddenPhotos();
      apply(v);
      await save(v);
      await new Promise(r => setTimeout(r, 250));
      const check = await readHiddenPhotos();
      if (stuck(check)) return check;
    }
    throw new Error("Could not save the hidden photo list. Please try again.");
  };
  const next = chain.then(run, run);
  chain = next.catch(() => undefined);
  return next;
}
export async function hidePhotos(list: { url: string; title: string }[]) {
  const at = new Date().toISOString();
  return change(v => { for (const p of list) v.photos[photoKey(p.url)] = { url: p.url, title: p.title.slice(0, 160), at }; },
    v => list.every(p => !!v.photos[photoKey(p.url)]));
}
export async function hidePhoto(url: string, title: string) {
  return hidePhotos([{ url, title }]);
}
export async function showPhoto(key: string) {
  return change(v => { delete v.photos[key]; }, v => !v.photos[key]);
}
export async function makeFirstPhoto(url: string, title: string) {
  const t = title.slice(0, 160);
  return change(v => { v.first = { ...(v.first ?? {}), [t]: { url, at: new Date().toISOString() } }; },
    v => v.first?.[t]?.url === url);
}
export async function setNoColorPhotos(title: string, off: boolean) {
  const t = title.slice(0, 160);
  return change(v => {
    const m = { ...(v.noColorPhotos ?? {}) };
    if (off) m[t] = new Date().toISOString(); else delete m[t];
    v.noColorPhotos = m;
  }, v => !!v.noColorPhotos?.[t] === off);
}
export async function setProductHidden(id: number, title: string, hidden: boolean) {
  return change(v => {
    const m = { ...(v.products ?? {}) };
    if (hidden) m[String(id)] = { title: title.slice(0, 160), at: new Date().toISOString() }; else delete m[String(id)];
    v.products = m;
  }, v => !!v.products?.[String(id)] === hidden);
}
