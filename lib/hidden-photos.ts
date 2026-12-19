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
  try {
    const { data } = await admin().storage.from(BUCKET).download(PATH);
    if (!data) return { photos: {} };
    const j = JSON.parse(await data.text()) as HiddenPhotos;
    return j && typeof j.photos === "object" && j.photos ? j : { photos: {} };
  } catch { return { photos: {} }; }
}
async function save(v: HiddenPhotos) {
  const { error } = await admin().storage.from(BUCKET).upload(PATH,
    new Blob([JSON.stringify(v)], { type: "application/json" }),
    { upsert: true, cacheControl: "0", contentType: "application/json" });
  if (error) throw new Error("Could not save the hidden photo list.");
}
export async function hidePhoto(url: string, title: string) {
  const v = await readHiddenPhotos();
  v.photos[photoKey(url)] = { url, title: title.slice(0, 160), at: new Date().toISOString() };
  await save(v);
  return v;
}
export async function showPhoto(key: string) {
  const v = await readHiddenPhotos();
  delete v.photos[key];
  await save(v);
  return v;
}
export async function makeFirstPhoto(url: string, title: string) {
  const v = await readHiddenPhotos();
  v.first = { ...(v.first ?? {}), [title.slice(0, 160)]: { url, at: new Date().toISOString() } };
  await save(v);
  return v;
}
export async function setNoColorPhotos(title: string, off: boolean) {
  const v = await readHiddenPhotos();
  const m = { ...(v.noColorPhotos ?? {}) };
  if (off) m[title.slice(0, 160)] = new Date().toISOString(); else delete m[title.slice(0, 160)];
  v.noColorPhotos = m;
  await save(v);
  return v;
}
export async function setProductHidden(id: number, title: string, hidden: boolean) {
  const v = await readHiddenPhotos();
  const m = { ...(v.products ?? {}) };
  if (hidden) m[String(id)] = { title: title.slice(0, 160), at: new Date().toISOString() }; else delete m[String(id)];
  v.products = m;
  await save(v);
  return v;
}
