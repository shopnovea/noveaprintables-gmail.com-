import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { COLORING_DESIGNS } from "../../../../lib/coloring-designs";
import { READY_DESIGNS } from "../../../../lib/ready-designs";

/** Owner only, READ ONLY: what each artist earned in a quarter
 * (5% of the item price, at least $1.00 per item; agreement v2026-12-21.2).
 * Never pays, emails or changes anything. */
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
const artistShareCents = (priceCents: number) => Math.max(100, Math.round(priceCents * 0.05));

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request))) return out({ error: "Sign in to NOVÉA Management first." }, 401);
  const b = await request.json().catch(() => ({})) as { year?: number; quarter?: number };
  const year = Number.isSafeInteger(b.year) ? Number(b.year) : new Date().getUTCFullYear();
  const quarter = [1, 2, 3, 4].includes(Number(b.quarter)) ? Number(b.quarter) : Math.floor(new Date().getUTCMonth() / 3) + 1;
  // Quarter boundaries in U.S. Eastern time (UTC-5; close enough for a payout list).
  const start = new Date(Date.UTC(year, (quarter - 1) * 3, 1, 5)).toISOString();
  const end = new Date(Date.UTC(year, quarter * 3, 1, 5)).toISOString();
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: orders, error } = await admin.from("orders")
    .select("id,product_name,product_type,amount_paid_cents,status,is_test,created_at,artwork_path,fulfillment_status")
    .eq("is_test", false).gte("created_at", start).lt("created_at", end).limit(5000);
  if (error) return out({ error: "Could not read orders." }, 503);
  const artistOf = new Map([
    ...COLORING_DESIGNS.filter(d => d.artist).map(d => [d.id, { artist: d.artist!, name: d.name }] as const),
    ...READY_DESIGNS.filter(d => d.artist).map(d => ["ready:" + d.id, { artist: d.artist!, name: d.name + " (ready-made)" }] as const)]);
  const bucket = admin.storage.from("artwork-designs");
  type Line = { orderId: string; date: string; product: string; page: string; priceCents: number; shareCents: number };
  const byArtist = new Map<string, Line[]>();
  let counted = 0, untracked = 0, skipped = 0;
  for (const o of orders ?? []) {
    if (/refund|cancel|void|disput/i.test(String(o.status ?? "") + " " + String(o.fulfillment_status ?? ""))) { skipped++; continue; }
    const m = String(o.artwork_path ?? "").match(/^live\/[^/]+\/([0-9a-f-]{36})\/([0-9a-f-]{36})\.png$/i);
    if (!m) { untracked++; continue; }
    const { data } = await bucket.download(`${m[1]}/${m[2]}.json`);
    if (!data) { untracked++; continue; }
    let rec: { designs?: string[]; shownPriceCents?: number | null };
    try { rec = JSON.parse(await data.text()); } catch { untracked++; continue; }
    counted++;
    const paid = Number(o.amount_paid_cents) || 0;
    const price = rec.shownPriceCents && rec.shownPriceCents > 0 ? Math.min(paid, rec.shownPriceCents) : paid;
    for (const id of rec.designs ?? []) {
      const a = artistOf.get(id);
      if (!a) continue;
      const list = byArtist.get(a.artist) ?? [];
      list.push({ orderId: "#" + String(o.id).slice(0, 8).toUpperCase(), date: String(o.created_at).slice(0, 10), product: String(o.product_name ?? o.product_type),
        page: a.name, priceCents: price, shareCents: artistShareCents(price) });
      byArtist.set(a.artist, list);
    }
  }
  const artists = [...byArtist.entries()].map(([artist, lines]) => ({ artist, items: lines.length, owedCents: lines.reduce((s, l) => s + l.shareCents, 0), lines }))
    .sort((a, b) => b.owedCents - a.owedCents);
  return out({ year, quarter, orders: (orders ?? []).length, counted, untracked, skipped, artists, artistPages: artistOf.size });
}
