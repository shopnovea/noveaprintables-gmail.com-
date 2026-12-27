import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { readPhotoState } from "../../../../lib/option-photos";
import { optionPhotoTargets } from "../../../../lib/novea-expansion-sale";

/** Owner only, read-only (12/27): products where Printify could not make
 * product photos (like the Early Access key holder). Changes nothing. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const reply = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !anon || !owner) return reply({ error: "Not configured." }, 503);
  if (!token) return reply({ error: "Please sign in." }, 401);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) return reply({ error: "Access denied." }, 403);
  try {
    const [state, targets] = await Promise.all([readPhotoState(), optionPhotoTargets()]);
    const rows = targets.map(t => ({ blueprintId: t.blueprintId, title: t.title,
      tries: state.failures[String(t.blueprintId)] ?? 0, done: !!state.completed[String(t.blueprintId)] }));
    const noPhotos = rows.filter(r => r.tries > 0 && !r.done).sort((a, b) => b.tries - a.tries || a.title.localeCompare(b.title));
    return reply({ total: rows.length, withPhotos: rows.filter(r => r.done).length,
      notTriedYet: rows.filter(r => !r.done && r.tries === 0).length, noPhotos });
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message.slice(0, 200) : "Could not read." }, 502);
  }
}
