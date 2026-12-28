import "server-only";
import { ownerAddedNewestFirst } from "../../../../lib/owner-added-products";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { getPrintifyConfig } from "../../../../lib/printify";
import { readPhotoManifest } from "../../../../lib/option-photos";
import { readShopList, readHiddenPhotos } from "../../../../lib/hidden-photos";
import { photoKey } from "../../../../lib/photo-key";
import { realPhotosOnly } from "../../../../lib/real-photos";
import { NOV_PUBLIC_288_STYLES } from "../../../../lib/nov-public-288-styles";
import { NOV_LEGACY_STYLES } from "../../../../lib/nov-legacy-styles";

/** Owner only, READ ONLY: look through one product's photos for spots of
 * Printify's green logo color and list the photos that have some. Nothing is
 * hidden here; the owner reviews the list and hides what she chooses. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function ownerAuthorized(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !anon || !owner || !token) return false;
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  return !error && !!user?.email_confirmed_at && user.email?.trim().toLowerCase() === owner;
}
const out = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

function baseProducts() {
  const seen = new Map<number, string>();
  for (const p of [...NOV_LEGACY_STYLES, ...NOV_PUBLIC_288_STYLES]) if (!seen.has(p.blueprintId)) seen.set(p.blueprintId, p.title);
  return seen;
}
/** Every product the shop shows: the fixed lists plus the newer products the
 * shop loads from /api/expansion-catalog (owner 12/23: finder had 412, shop 495). */
async function products(origin: string) {
  const seen = baseProducts();
  const cover = new Map<number, string>();
  try {
    const r = await fetch(origin + "/api/expansion-catalog", { cache: "no-store", signal: AbortSignal.timeout(15000) });
    const j = r.ok ? await r.json() as { items?: unknown } : null;
    if (Array.isArray(j?.items)) for (const raw of j.items) {
      const x = raw as { blueprintId?: unknown; title?: unknown; image?: unknown };
      if (!Number.isSafeInteger(x.blueprintId) || typeof x.title !== "string") continue;
      const id = x.blueprintId as number;
      if (!seen.has(id)) seen.set(id, x.title);
      if (typeof x.image === "string") cover.set(id, x.image);
    }
  } catch { /* fixed lists only */ }
  return [...seen].map(([blueprintId, title]) => ({ blueprintId, title, image: cover.get(blueprintId) }));
}
const allowed = (u: string) => { try { const h = new URL(u).hostname; return h === "images.printify.com" || h.endsWith(".supabase.co"); } catch { return false; } };

/** Share of pixels in Printify's logo green, and whether they sit in one small spot. */
async function greenScore(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), cache: "no-store" });
  if (!r.ok) return null;
  const { data, info } = await sharp(Buffer.from(await r.arrayBuffer())).resize(320, 320, { fit: "inside" })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  let n = 0, minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, R = data[i], G = data[i + 1], B = data[i + 2];
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    if (mx !== G || mx < 110 || mx - mn < 70) continue;          // bright, strongly green
    let h = 60 * (((B - R) / (mx - mn)) + 2);                      // hue of a green-max pixel
    if (h < 0) h += 360;
    if (h < 118 || h > 160) continue;                              // Printify green, not lime or teal
    n++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const share = n / (W * H);
  const box = n ? ((maxX - minX + 1) * (maxY - minY + 1)) / (W * H) : 0;
  return { share, box, n };
}

// Owner 12/28: products she added most recently are checked (and listed) first.
async function newestFirst<T extends { blueprintId: number }>(list: T[]): Promise<T[]> {
  const order = await ownerAddedNewestFirst().catch(() => [] as number[]);
  const rank = new Map(order.map((id, i) => [id, i]));
  return list.map((p, i) => ({ p, i })).sort((a, b) =>
    (rank.get(a.p.blueprintId) ?? 1e9) - (rank.get(b.p.blueprintId) ?? 1e9) || a.i - b.i).map(x => x.p);
}
export async function POST(request: Request) {
  if (!(await ownerAuthorized(request))) return out({ error: "Sign in to NOVÉA Management first." }, 401);
  let body: { action?: string; blueprintId?: number; title?: string; image?: string; any?: boolean; all?: boolean } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  if (body.action === "list") {
    // Skip products the owner already hid from the shop.
    const h = await readHiddenPhotos().catch(() => null);
    const gone = new Set(Object.keys(h?.products ?? {}).map(Number));
    // Use the exact cards the shop last showed the owner; fall back to the full lists.
    const saved = await readShopList();
    if (saved && saved.list.length) {
      const seen = new Map<number, { blueprintId: number; title: string; image?: string }>();
      let noId = 0;
      for (const c of saved.list) {
        if (typeof c.blueprintId !== "number") { noId++; continue; }
        if (gone.has(c.blueprintId) || seen.has(c.blueprintId)) continue;
        seen.set(c.blueprintId, { blueprintId: c.blueprintId, title: c.title, image: c.image || undefined });
      }
      return out({ products: await newestFirst([...seen.values()]), shopCards: saved.list.length, noId, savedAt: saved.at });
    }
    return out({ products: await newestFirst((await products(new URL(request.url).origin)).filter(x => !gone.has(x.blueprintId))), fallback: true });
  }
  if (!Number.isSafeInteger(body.blueprintId)) return out({ error: "Unknown product." }, 400);
  const p = { blueprintId: body.blueprintId as number,
    title: baseProducts().get(body.blueprintId as number) ?? (typeof body.title === "string" ? body.title.slice(0, 160) : "Product") };
  const hidden = await readHiddenPhotos().catch(() => ({ photos: {} as Record<string, { url: string }> }));
  const hiddenKeys = new Set(Object.values(hidden.photos ?? {}).map(h => photoKey(h.url)));
  // Owner 12/24: a color copy of a hidden photo is hidden too (the shop
  // already skips these); copies are named c-<first 20 of sha1(original)>.
  const hiddenCodes = new Set(Object.values(hidden.photos ?? {}).map(h => typeof h?.url === "string" ? createHash("sha1").update(h.url).digest("hex").slice(0, 20) : ""));
  const copyOfHidden = (u: string) => { const m = /\/c-([0-9a-f]{20})\.[a-z]+$/i.exec(u.split("?")[0]); return !!m && hiddenCodes.has(m[1]); };
  const urls = new Set<string>();
  try {
    const { token } = getPrintifyConfig();
    const r = await fetch("https://api.printify.com/v1/catalog/blueprints/" + p.blueprintId + ".json",
      { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, signal: AbortSignal.timeout(15000), cache: "no-store" });
    if (r.ok) {
      // Same rule as the shop: real photos only, first 24.
      const j = await r.json() as { images?: unknown };
      const raw = Array.isArray(j.images) ? j.images.filter((u): u is string => typeof u === "string") : [];
      for (const u of (await realPhotosOnly(raw)).slice(0, 24)) urls.add(u);
    }
  } catch { /* gallery unavailable */ }
  // The card's own cover photo (newer products show it first).
  if (typeof body.image === "string" && allowed(body.image)) urls.add(body.image);
  // Color photos: only the plain-product set the shop shows, and only when
  // the owner hasn't turned color photos off for this product.
  const m = await readPhotoManifest(p.blueprintId).catch(() => null);
  const colorOff = !!(hidden as { noColorPhotos?: Record<string, string> }).noColorPhotos?.[p.title];
  if (m?.art === "real-v1" && !colorOff) for (const u of Object.values(m.photos ?? {})) if (typeof u === "string") urls.add(u);
  const found: Array<{ url: string; share: number }> = [];
  const seenKeys = new Set<string>();
  const list = [...urls].filter(u => {
    if (!allowed(u) || hiddenKeys.has(photoKey(u)) || copyOfHidden(u) || seenKeys.has(photoKey(u))) return false;
    seenKeys.add(photoKey(u)); return true;
  });
  // "all": just list every photo still showing (no scan) for the owner to look over.
  if (body.all) return out({ title: p.title, checked: list.length, found: list.map(url => ({ url, share: 0 })) });
  for (let i = 0; i < list.length; i += 4) {
    await Promise.all(list.slice(i, i + 4).map(async u => {
      try {
        const s = await greenScore(u);
        // A logo is a small green spot: a few dozen pixels, not most of the photo.
        // "any": every photo with a noticeable amount of green (owner picks).
        if (s && s.n >= 25 && (body.any || (s.share < 0.06 && s.box < 0.25))) found.push({ url: u, share: Math.round(s.share * 10000) / 100 });
      } catch { /* skip */ }
    }));
  }
  return out({ title: p.title, checked: list.length, found });
}
