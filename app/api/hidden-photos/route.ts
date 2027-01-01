import "server-only";
import { clearHiddenProductCache } from "../../../lib/auto-hidden";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { readHiddenPhotos, hidePhoto, hidePhotos, saveShopList, showPhoto, makeFirstPhoto, setNoColorPhotos, setProductHidden } from "../../../lib/hidden-photos";
import { photoKey } from "../../../lib/photo-key";

/** GET (public): which photos the shop should skip. POST (owner only):
 * list / hide / show. Display only; products are never changed. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET() {
  const v = await readHiddenPhotos();
  // Keys are worked out from each saved picture's address (older entries
  // were saved under a shared id; this keeps only that one picture hidden).
  const keys = [...new Set(Object.values(v.photos).map(p => photoKey(p.url)))];
  const first = Object.fromEntries(Object.entries(v.first ?? {}).map(([t, f]) => [t, photoKey(f.url)]));
  const firstAt = Object.fromEntries(Object.entries(v.first ?? {}).map(([t, f]) => [t, f.at]));
  const noColor = Object.keys(v.noColorPhotos ?? {});
  return NextResponse.json({ keys, first, firstAt, noColor },
    { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request)))
    return NextResponse.json({ error: "Sign in to NOVÉA Management first." }, { status: 401 });
  let body: { action?: unknown; url?: unknown; title?: unknown; key?: unknown; id?: unknown } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  try {
    if (body.action === "hide" && typeof body.url === "string" && /^https:\/\//.test(body.url)) {
      const v = await hidePhoto(body.url, typeof body.title === "string" ? body.title : "");
      return NextResponse.json({ ok: true, photos: v.photos }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "saveShopList" && Array.isArray((body as {list?:unknown}).list)) {
      const list = ((body as {list:unknown[]}).list).slice(0, 2000).flatMap(c => {
        const q = c as { title?: unknown; blueprintId?: unknown; image?: unknown };
        if (typeof q?.title !== "string") return [];
        return [{ title: q.title.slice(0, 160), blueprintId: Number.isSafeInteger(q.blueprintId) ? q.blueprintId as number : null,
          image: typeof q.image === "string" && /^https:\/\//.test(q.image) ? q.image.slice(0, 500) : "" }];
      });
      await saveShopList(list);
      return NextResponse.json({ ok: true, count: list.length }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "hideMany" && Array.isArray((body as {photos?:unknown}).photos)) {
      const list = ((body as {photos:unknown[]}).photos).slice(0, 60).flatMap(p => {
        const q = p as { url?: unknown; title?: unknown };
        return typeof q?.url === "string" && /^https:\/\//.test(q.url)
          ? [{ url: q.url, title: typeof q.title === "string" ? q.title : "" }] : [];
      });
      if (!list.length) return NextResponse.json({ error: "No photos to hide." }, { status: 400 });
      const v = await hidePhotos(list);
      return NextResponse.json({ ok: true, photos: v.photos, count: Object.keys(v.photos).length }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "show" && typeof body.key === "string" && body.key.length < 600) {
      const v = await showPhoto(body.key);
      return NextResponse.json({ ok: true, photos: v.photos }, { headers: { "Cache-Control": "no-store" } });
    }
    if ((body.action === "hideProduct" || body.action === "showProduct") && Number.isSafeInteger(body.id)) {
      const v = await setProductHidden(body.id as number, typeof body.title === "string" ? body.title : "", body.action === "hideProduct");
      clearHiddenProductCache();
      return NextResponse.json({ ok: true, products: v.products ?? {} }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "listProducts") {
      const v = await readHiddenPhotos();
      return NextResponse.json({ products: v.products ?? {} }, { headers: { "Cache-Control": "no-store" } });
    }
    if ((body.action === "nocolor" || body.action === "color") && typeof body.title === "string" && body.title) {
      await setNoColorPhotos(body.title, body.action === "nocolor");
      return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "first" && typeof body.url === "string" && /^https:\/\//.test(body.url) && typeof body.title === "string" && body.title) {
      await makeFirstPhoto(body.url, body.title);
      return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "list") {
      const v = await readHiddenPhotos();
      return NextResponse.json({ ok: true, photos: v.photos }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ error: "Unknown request." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed." }, { status: 500 });
  }
}
