import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { listSubscribers } from "../../../../lib/free-pages";

/** Owner only: free coloring page sign-ups (list or CSV). */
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
export async function POST(request: Request) {
  if (!(await ownerAuthorized(request))) return NextResponse.json({ error: "Sign in to NOVÉA Management first." }, { status: 401 });
  const list = await listSubscribers();
  return NextResponse.json({ subscribers: list }, { headers: { "Cache-Control": "no-store" } });
}
