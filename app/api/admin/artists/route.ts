import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/** Owner only, READ ONLY: list artist submissions with 1-hour view links. */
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

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request))) return out({ error: "Sign in to NOVÉA Management first." }, 401);
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const bucket = admin.storage.from("artist-submissions");
  const { data: folders, error } = await bucket.list("records", { limit: 1000 });
  if (error) return out({ submissions: [] });
  const items: Array<Record<string, unknown>> = [];
  for (const folder of folders ?? []) {
    const { data: files } = await bucket.list("records/" + folder.name, { limit: 1000 });
    for (const f of files ?? []) {
      const { data } = await bucket.download(`records/${folder.name}/${f.name}`);
      if (!data) continue;
      try {
        const r = JSON.parse(await data.text()) as Record<string, unknown>;
        const signed = typeof r.file === "string" ? (await bucket.createSignedUrl(r.file, 3600)).data?.signedUrl : null;
        items.push({ ...r, view: signed ?? null });
      } catch { /* skip unreadable record */ }
    }
  }
  items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return out({ submissions: items.slice(0, 300) });
}
