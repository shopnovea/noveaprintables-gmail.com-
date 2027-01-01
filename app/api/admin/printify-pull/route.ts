import "server-only";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { printify } from "../../../../lib/option-photo-job";
import { ensurePhotoBucket, OPTION_PHOTO_BUCKET } from "../../../../lib/option-photos";
import { READY_FOLDER, type PulledDesign } from "../../../../lib/pulled-designs";

/** Owner only (12/27): read the products she saved in Printify and copy a
 * product's design and mockup photos onto the site as a ready design.
 * Read-only on Printify: nothing is published, ordered, changed or deleted there. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const reply = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

type PImage = { src?: string; is_default?: boolean; position?: string; variant_ids?: number[] };
type PPlace = { position?: string; images?: { id?: string; width?: number; height?: number; src?: string; x?: number; y?: number; scale?: number; angle?: number;
  type?: string; input_text?: string; text?: string; font_family?: string; font_color?: string }[] };
type PProduct = { id?: string; title?: string; blueprint_id?: number; created_at?: string; images?: PImage[];
  variants?: { id?: number; is_enabled?: boolean }[]; print_areas?: { variant_ids?: number[]; placeholders?: PPlace[] }[] };

async function owner(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !anon || !service || !ownerEmail) return { error: reply({ error: "Not configured." }, 503) };
  if (!token) return { error: reply({ error: "Please sign in." }, 401) };
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== ownerEmail) return { error: reply({ error: "Access denied." }, 403) };
  return { db: createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } }), url };
}

// Site-made helper products in Printify that are not the owner's designs.
// Owner 12/29: products made for orders ("NOVÉA Personalized … - <order number>")
// and preview copies are not designs to pull in.
const internal = (t: string) => /DO NOT PRINT|^NOVÉA (INTERNAL|PRIVATE|PREVIEW)|novea-preview|^NOVEA-TEMP|^NOVÉA Personalized .* - [0-9a-f]{8}-[0-9a-f]{4}-/i.test(t);

async function savedProducts(shopId: string): Promise<{ list: PProduct[]; missed: number }> {
  // Printify lists newest first; small pages, and a page that errors is skipped (12/27: HTTP 500 on big pages).
  const out: PProduct[] = [];
  let missed = 0;
  // Owner 12/28: "Big Sister won't come over". When a 10-item page failed, only
  // the first 5 were read again, so up to 5 products went missing. Now each
  // failed page is read again in 5s, and a failed 5 is read one by one, so only
  // a single broken product can ever be skipped.
  type Page = { data?: PProduct[]; last_page?: number };
  const get = (limit: number, page: number) =>
    printify<Page>(`/v1/shops/${shopId}/products.json?limit=${limit}&page=${page}`).catch(() => null);
  const add = (r: Page | null) => { for (const p of r?.data ?? []) if (p.id && p.title && !internal(p.title)) out.push(p); };
  // Owner 12/28 ("baby girl is not there"): design previews also make (hidden)
  // Printify products, and a busy day of previews filled all 8 pages read
  // before. Keep reading until 60 real products are found (up to 40 pages).
  for (let page = 1; page <= 40 && out.length < 60; page++) {
    const r = await get(10, page);
    if (r) { add(r); if (!r.last_page || page >= r.last_page) break; continue; }
    let gotAny = false;
    for (const half of [page * 2 - 1, page * 2]) {
      const h = await get(5, half);
      if (h) { add(h); gotAny = true; continue; }
      for (let k = 1; k <= 5; k++) { const one = await get(1, (half - 1) * 5 + k); if (one) { add(one); gotAny = true; } else missed++; }
    }
    if (!gotAny && ++missed >= 3) break;
  }
  const seen = new Set<string>();
  for (let i = out.length - 1; i >= 0; i--) { if (seen.has(out[i].id)) out.splice(i, 1); else seen.add(out[i].id); }
  return { list: out, missed };
}

async function readIndex(db: SupabaseClient): Promise<PulledDesign[]> {
  // Owner 12/29: "Opens as" picks didn't stick: a cached copy of the list was read,
  // so the next save wrote the old list back. Always read the newest copy.
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (base) {
    const r = await fetch(`${base}/storage/v1/object/public/${OPTION_PHOTO_BUCKET}/${READY_FOLDER}/index.json?fresh=${Date.now()}`,
      { cache: "no-store", headers: { "Cache-Control": "no-cache" } }).catch(() => null);
    if (r?.ok) { try { const j = await r.json(); if (Array.isArray(j)) return j; } catch { /* use the other way */ } }
  }
  const { data } = await db.storage.from(OPTION_PHOTO_BUCKET).download(`${READY_FOLDER}/index.json`);
  if (!data) return [];
  try { const j = JSON.parse(await data.text()); return Array.isArray(j) ? j : []; } catch { return []; }
}
// Owner 12/31: items she hid from this page (Printify itself is never changed).
async function readHidden(db: SupabaseClient): Promise<string[]> {
  const ok = (j: unknown) => Array.isArray(j) ? j.filter((x): x is string => typeof x === "string") : [];
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (base) {
    const r = await fetch(`${base}/storage/v1/object/public/${OPTION_PHOTO_BUCKET}/${READY_FOLDER}/hidden-on-pull-page.json?fresh=${Date.now()}`,
      { cache: "no-store", headers: { "Cache-Control": "no-cache" } }).catch(() => null);
    if (r?.ok) { try { return ok(await r.json()); } catch { /* use the other way */ } }
    if (r?.status === 400 || r?.status === 404) return [];
  }
  const { data } = await db.storage.from(OPTION_PHOTO_BUCKET).download(`${READY_FOLDER}/hidden-on-pull-page.json`);
  if (!data) return [];
  try { return ok(JSON.parse(await data.text())); } catch { return []; }
}
async function writeHidden(db: SupabaseClient, ids: string[]) {
  const { error } = await db.storage.from(OPTION_PHOTO_BUCKET).upload(`${READY_FOLDER}/hidden-on-pull-page.json`,
    new Blob([JSON.stringify(ids.slice(0, 2000))], { type: "application/json" }), { upsert: true, contentType: "application/json", cacheControl: "10" });
  if (error) throw Error("Could not save: " + error.message.slice(0, 120));
}
async function writeIndex(db: SupabaseClient, list: PulledDesign[]) {
  const { error } = await db.storage.from(OPTION_PHOTO_BUCKET).upload(`${READY_FOLDER}/index.json`,
    new Blob([JSON.stringify(list)], { type: "application/json" }), { upsert: true, contentType: "application/json", cacheControl: "10" });
  if (error) throw Error("Could not save the list: " + error.message.slice(0, 120));
}

/** Download a picture from Printify the way a browser would. */
async function grab(src: string): Promise<{ bytes: Uint8Array; type: string } | null> {
  // Owner 12/27: keep it quick so the page always gets an answer (it used to wait minutes and show nothing).
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(src, { cache: "no-store", signal: AbortSignal.timeout(25000), headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36",
        Accept: "image/avif,image/webp,image/png,image/jpeg,*/*" } });
      if (r.ok) {
        const bytes = new Uint8Array(await r.arrayBuffer());
        const type = bytes[0] === 0x89 ? "image/png" : bytes[0] === 0xff ? "image/jpeg" : bytes[8] === 0x57 ? "image/webp" : "";
        // Owner 12/30: big photos (her truck puzzle) were over the old 6 MB limit, so the
        // design never copied over and the card opened blank.
        if (type && bytes.length > 500 && bytes.length < 25_000_000) return { bytes, type };
      }
    } catch { /* try again */ }
    await new Promise(res => setTimeout(res, 800));
  }
  return null;
}
/** "im-a-big-sister_2.png" → "Im A Big Sister" (Printify library file names). */
const prettyName = (f: string) => f.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ").replace(/\s*\(?\d+\)?\s*$/, "")
  .replace(/\s+/g, " ").trim().replace(/\b\w/g, c => c.toUpperCase()).slice(0, 80);
const ext = (t: string) => t === "image/png" ? "png" : t === "image/webp" ? "webp" : "jpg";

function pngSize(b: Uint8Array): { w: number; h: number } | null {
  if (b[0] !== 0x89 || b.length < 24) return null;
  const v = new DataView(b.buffer, b.byteOffset);
  return { w: v.getUint32(16), h: v.getUint32(20) };
}

export async function POST(request: Request) {
  const o = await owner(request);
  if ("error" in o) return o.error;
  const { db, url } = o;
  const body = await request.json().catch(() => ({})) as { action?: unknown; productId?: unknown; showInShop?: unknown; readyId?: unknown; designName?: unknown; hidden?: unknown; inReady?: unknown };
  let shopId = "";
  try { shopId = getPrintifyConfig().shopId; } catch { return reply({ error: "Printify is not set up." }, 503); }

  try {
    if (body.action === "list") {
      const [{ list: products, missed }, index, hidden] = await Promise.all([savedProducts(shopId), readIndex(db), readHidden(db)]);
      if (!products.length && missed) return reply({ error: "Printify isn't answering right now (it sent an error). Try again in a few minutes." }, 502);
      return reply({ missed, products: products.map(p => ({ id: p.id, title: p.title, created: p.created_at ?? "",
        photo: (p.images ?? []).find(i => i.is_default)?.src ?? p.images?.[0]?.src ?? "",
        onSite: index.some(d => d.id === p.id) })), onSite: index, hidden });
    }
    if (body.action === "hide") {
      const id = String(body.productId ?? "");
      if (!/^(?:lib-)?[0-9a-f]{24}$/i.test(id)) return reply({ error: "Unknown item." }, 400);
      const now = await readHidden(db);
      const next = body.hidden === false ? now.filter(x => x !== id) : [id, ...now.filter(x => x !== id)];
      await writeHidden(db, next);
      return reply({ success: true, hidden: next, message: body.hidden === false ? "Showing it again." : "Hidden from this page. Nothing changed in Printify." });
    }
    // Owner 12/28: pictures in her Printify "My library" (uploads) can go into Ready designs.
    if (body.action === "library") {
      type Up = { id?: string; file_name?: string; width?: number; height?: number; mime_type?: string; preview_url?: string; upload_time?: string };
      const ups: Up[] = [];
      for (let page = 1; page <= 5; page++) {
        const r = await printify<{ data?: Up[]; last_page?: number }>(`/v1/uploads.json?limit=50&page=${page}`).catch(() => null);
        if (!r) break;
        ups.push(...(r.data ?? []));
        if (!r.last_page || page >= r.last_page) break;
      }
      const index = await readIndex(db);
      return reply({ uploads: ups.filter(u => u.id && /^https:\/\//.test(u.preview_url ?? "") && !/^novea[-_]|preview/i.test(u.file_name ?? ""))
        .map(u => ({ id: u.id, name: prettyName(u.file_name ?? ""), photo: u.preview_url, added: index.some(d => d.id === "lib-" + u.id) })) });
    }
    if (body.action === "libuse") {
      const uploadId = typeof body.productId === "string" && /^[a-f0-9]{24}$/i.test(body.productId) ? body.productId : "";
      if (!uploadId) return reply({ error: "Pick a picture." }, 400);
      const up = await printify<{ id?: string; file_name?: string; width?: number; height?: number; preview_url?: string }>(`/v1/uploads/${uploadId}.json`);
      if (!up.preview_url) return reply({ error: "Printify didn't give a link to that picture." }, 409);
      const f = await grab(up.preview_url);
      if (!f) return reply({ error: "That picture didn't download from Printify. Try again in a minute." }, 502);
      await ensurePhotoBucket(db);
      const path = `${READY_FOLDER}/lib-${uploadId}/design.${ext(f.type)}`;
      const { error } = await db.storage.from(OPTION_PHOTO_BUCKET).upload(path, Buffer.from(f.bytes), { upsert: true, contentType: f.type, cacheControl: "31536000" });
      if (error) throw Error("Could not save the picture: " + error.message.slice(0, 120));
      const size = pngSize(f.bytes);
      const aspect = size ? size.w / size.h : up.width && up.height ? up.width / up.height : 1;
      const entry: PulledDesign = { id: "lib-" + uploadId, title: prettyName(up.file_name ?? "") || "Design",
        design: `${url}/storage/v1/object/public/${OPTION_PHOTO_BUCKET}/${path}?v=${Date.now()}`, aspect,
        designHash: createHash("sha1").update(f.bytes).digest("hex"), mockups: [], showInShop: false, added: new Date().toISOString() };
      const index = await readIndex(db);
      await writeIndex(db, [entry, ...index.filter(d => d.id !== entry.id)].slice(0, 300));
      return reply({ success: true, message: `Added "${entry.title}" to Ready designs.` });
    }
    const productId = typeof body.productId === "string" && /^(lib-)?[a-f0-9]{24}$/i.test(body.productId) ? body.productId : "";
    if (!productId) return reply({ error: "Pick a product." }, 400);

    // Owner 1/1: take a design out of Ready designs (or put it back) without hiding it from her.
    if (body.action === "inready") {
      const on = body.inReady === true;
      const index = await readIndex(db);
      const hash = index.find(d => d.id === productId)?.designHash;
      const next = index.filter(d => on || d.id !== productId || !d.id.startsWith("lib-"))
        .map(d => d.id === productId || (!on && hash && d.designHash === hash) ? { ...d, inReady: on ? undefined : false } : d);
      await writeIndex(db, next);
      return reply({ success: true, message: on ? "Back in Ready designs." : "Removed from Ready designs." });
    }
    if (body.action === "remove") {
      const index = await readIndex(db);
      await writeIndex(db, index.filter(d => d.id !== productId));
      return reply({ success: true, message: "Removed from your site. (Printify was not changed.)" });
    }
    if (body.action === "name") {
      const designName = typeof body.designName === "string" ? body.designName.replace(/[<>]/g, "").trim().slice(0, 60) : "";
      const index = await readIndex(db);
      await writeIndex(db, index.map(d => d.id === productId ? { ...d, designName: designName || undefined } : d));
      return reply({ success: true, message: designName ? `Named "${designName}".` : "Name cleared." });
    }
    if (body.action === "ready") {
      const readyId = typeof body.readyId === "string" && /^[a-z0-9-]{2,60}$/.test(body.readyId) ? body.readyId : "";
      const index = await readIndex(db);
      await writeIndex(db, index.map(d => d.id === productId ? { ...d, readyId: readyId || undefined } : d));
      return reply({ success: true, message: "Saved ✓" });
    }
    if (body.action === "shop") {
      const index = await readIndex(db);
      await writeIndex(db, index.map(d => d.id === productId ? { ...d, showInShop: !!body.showInShop } : d));
      return reply({ success: true });
    }
    if (body.action !== "use" || productId.startsWith("lib-")) return reply({ error: "Unknown action." }, 400);

    const p = await printify<PProduct>(`/v1/shops/${shopId}/products/${productId}.json`);
    if (!p.id || !p.title || internal(p.title)) return reply({ error: "That product can't be used." }, 400);
    await ensurePhotoBucket(db);

    // The design: the biggest picture placed on the product (front first).
    const places = (p.print_areas ?? []).flatMap(a => a.placeholders ?? []);
    const imgs = [...places.filter(x => x.position === "front"), ...places.filter(x => x.position !== "front")]
      .flatMap(x => x.images ?? []).filter(i => i.id);
    let design: { bytes: Uint8Array; type: string } | null = null;
    let usedImg: (typeof imgs)[number] | null = null;
    let lastWhy = "Printify didn't list a design picture on this product.";
    for (const im of imgs) {
      let src = im.src ?? "";
      if (!src) {
        const up = await printify<{ preview_url?: string }>(`/v1/uploads/${im.id}.json`).catch(() => null);
        src = up?.preview_url ?? "";
      }
      if (!src) { lastWhy = "Printify didn't give a link to the design picture."; continue; }
      design = await grab(src);
      if (design) { usedImg = im; break; }
      // Then Printify's own copy of the upload, if the first link didn't work.
      if (im.id) {
        const up = await printify<{ preview_url?: string }>(`/v1/uploads/${im.id}.json`).catch(() => null);
        if (up?.preview_url && up.preview_url !== src) design = await grab(up.preview_url);
        if (design) { usedImg = im; break; }
      }
      lastWhy = "Printify's design picture didn't download.";
    }
    // Owner 12/27: words typed with Printify's own text tool have no picture file to copy.
    // Then only the product photos are added (no ready design).
    const folder = `${READY_FOLDER}/${productId}`;
    const put = async (name: string, f: { bytes: Uint8Array; type: string }) => {
      const path = `${folder}/${name}.${ext(f.type)}`;
      const { error } = await db.storage.from(OPTION_PHOTO_BUCKET).upload(path, Buffer.from(f.bytes),
        { upsert: true, contentType: f.type, cacheControl: "31536000" });
      if (error) throw Error("Could not save a picture: " + error.message.slice(0, 120));
      return `${url}/storage/v1/object/public/${OPTION_PHOTO_BUCKET}/${path}?v=${Date.now()}`;
    };
    const designUrl = design ? await put("design", design) : "";
    const size = design ? pngSize(design.bytes) : null;
    const fromPrintify = imgs[0]?.width && imgs[0]?.height ? imgs[0].width / imgs[0].height : 1;
    const aspect = size ? size.w / size.h : fromPrintify;

    // Mockup photos: the main one first. Owner 12/29 (wedding invitation): Printify
    // has one photo per size/color, so the first 5 were all the same front.
    // Take one photo per camera view (front, back, side…), from the main
    // size/color first, then other views.
    const all = (p.images ?? []).filter(i => i.src && /^https:\/\//.test(i.src));
    const main = all.find(i => i.is_default) ?? all[0];
    const mainVariants = new Set(main?.variant_ids ?? []);
    const sameVariant = (i: PImage) => (i.variant_ids ?? []).some(v => mainVariants.has(v));
    const ordered = [...(main ? [main] : []), ...all.filter(i => i !== main && sameVariant(i)), ...all.filter(i => i !== main && !sameVariant(i))];
    const view = (i: PImage) => {
      try { const u = new URL(i.src as string); return u.searchParams.get("camera_label") || (u.pathname.split("/")[4] ?? "") || i.position || i.src as string; }
      catch { return i.position || (i.src as string); }
    };
    const seenView = new Set<string>(); const photos: string[] = [];
    for (const i of ordered) { const k = view(i); if (seenView.has(k)) continue; seenView.add(k); photos.push(i.src as string); }
    // All photos at once (up to 5), not one after another.
    const got = await Promise.all([...new Set(photos)].slice(0, 5).map(async (src, n) => {
      const f = await grab(src); return f ? await put("mockup-" + n, f) : "";
    }));
    const mockups = got.filter(Boolean);
    // Owner 12/31: open in the color she made the mockup in (Ivory, not the first color, White).
    const enabled = (p.variants ?? []).filter(v => v.is_enabled && v.id);
    const variantId = (enabled.find(v => mainVariants.has(v.id as number)) ?? enabled[0])?.id;
    const entry: PulledDesign = { id: productId, title: p.title.slice(0, 120), design: designUrl, aspect,
      designHash: design ? createHash("sha1").update(design.bytes).digest("hex") : undefined,
      mockups, variantId, blueprintId: p.blueprint_id, showInShop: mockups.length > 0, added: new Date().toISOString() };
    if (!design && !mockups.length) return reply({ error: lastWhy + " Its product photos didn't download either. Nothing was added." }, 409);
    // Owner 12/31: words typed with Printify's text tool come over as text (her tank top's "She said I'll cut your bangs").
    const sameSpot = places.find(x => (x.images ?? []).some(i => i === usedImg)) ?? places.find(x => x.position === "front") ?? places[0];
    const texts = (sameSpot?.images ?? []).map(i => {
      const t = typeof i.input_text === "string" ? i.input_text : typeof i.text === "string" ? i.text : "";
      const num = (v: unknown, d: number) => typeof v === "number" && Number.isFinite(v) ? v : d;
      return t.trim() ? { text: t.slice(0, 300), x: num(i.x, .5), y: num(i.y, .5), scale: num(i.scale, .5), angle: num(i.angle, 0),
        font: typeof i.font_family === "string" ? i.font_family.slice(0, 60) : undefined,
        color: typeof i.font_color === "string" && /^#[0-9a-f]{3,8}$/i.test(i.font_color) ? i.font_color : undefined } : null;
    }).filter((t): t is NonNullable<typeof t> => !!t).slice(0, 12);
    if (texts.length) entry.texts = texts;
    if (usedImg && [usedImg.x, usedImg.y, usedImg.scale].every(v => typeof v === "number" && Number.isFinite(v)) && (usedImg.scale as number) > 0)
      entry.place = { x: usedImg.x as number, y: usedImg.y as number, scale: usedImg.scale as number,
        angle: typeof usedImg.angle === "number" && Number.isFinite(usedImg.angle) ? usedImg.angle : 0 };
    const index = await readIndex(db);
    // Owner 12/30: "Update on my site" keeps her "Opens as", design name, place and show/hide choice.
    const old = index.find(d => d.id === productId);
    if (old) {
      if (old.readyId) entry.readyId = old.readyId;
      if (old.designName) entry.designName = old.designName;
      if (old.showInShop === false) entry.showInShop = false;
      if (old.inReady === false) entry.inReady = false;
      if (old.added) entry.added = old.added;
    }
    await writeIndex(db, [entry, ...index.filter(d => d.id !== productId)].slice(0, 200));
    return reply({ success: true, entry, message: `Added "${entry.title}" with ${mockups.length} product photo${mockups.length === 1 ? "" : "s"}.` +
      (texts.length ? ` Words brought over: ${texts.length}.` : "") +
      (design ? "" : " Its words were made with Printify's text tool, so there's no design picture to reuse; only the photos were added.") +
      (mockups.length ? "" : " Printify's product photos didn't download, so it shows as a design only.") });
  } catch (e) {
    return reply({ error: (e instanceof Error ? e.message.slice(0, 200) : "Something went wrong") + " Nothing was changed in Printify." }, 502);
  }
}
