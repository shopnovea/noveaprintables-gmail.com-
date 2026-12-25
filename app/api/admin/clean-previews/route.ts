import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { FREE_PRINTABLES } from "../../../../lib/free-printables";
import { createPaidCursive } from "../../learning-sheet/traditional-cursive";
import { OPTION_PHOTO_BUCKET } from "../../../../lib/option-photos";

/** Owner only: make clean (unwatermarked) preview pictures for the free
 * printables (owner, 12/21). The owner's browser renders each original PDF
 * and sends back a small JPEG, saved to public storage clean-previews/<id>.jpg. */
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
function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}
const ok = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request))) return ok({ error: "Sign in to NOVÉA Management first." }, 401);
  let body: { action?: string; id?: string; jpeg?: string } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  const db = admin();
  if (body.action === "list") {
    const { data } = await db.storage.from(OPTION_PHOTO_BUCKET).list("clean-previews", { limit: 1000 });
    const done = new Set((data ?? []).map(f => f.name.replace(/\.jpg$/, "")));
    return ok({ items: FREE_PRINTABLES.map(p => ({ id: p.id, name: p.name, section: p.section, done: done.has(p.id) })) });
  }
  const p = FREE_PRINTABLES.find(x => x.id === body.id);
  if (!p) return ok({ error: "Unknown printable." }, 404);
  if (body.action === "pdf") {
    // The original PDF for the owner's browser to draw.
    if (p.kind === "cursive") {
      const r = await createPaidCursive(p.id, "pdf");
      if (typeof r.body === "string") return ok({ error: "No PDF." }, 500);
      return new NextResponse(new Uint8Array(r.body), { headers: { "Content-Type": "application/pdf", "Cache-Control": "no-store" } });
    }
    if (p.kind === "public") return ok({ url: "/" + p.file });
    const { data, error } = await db.storage.from("printable-files").createSignedUrl(p.file!, 300);
    if (error || !data?.signedUrl) return ok({ error: "Original PDF not found: " + p.file }, 404);
    return ok({ url: data.signedUrl });
  }
  if (body.action === "save") {
    const m = typeof body.jpeg === "string" ? body.jpeg.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/) : null;
    if (!m) return ok({ error: "Bad picture." }, 400);
    const bytes = Buffer.from(m[1], "base64");
    if (bytes.length > 600_000) return ok({ error: "Picture too large." }, 400);
    const { error } = await db.storage.from(OPTION_PHOTO_BUCKET).upload(`clean-previews/${p.id}.jpg`, new Blob([bytes], { type: "image/jpeg" }),
      { upsert: true, cacheControl: "604800", contentType: "image/jpeg" });
    if (error) return ok({ error: "Save failed: " + error.message.slice(0, 120) }, 500);
    return ok({ saved: true });
  }
  return ok({ error: "Unknown action." }, 400);
}
