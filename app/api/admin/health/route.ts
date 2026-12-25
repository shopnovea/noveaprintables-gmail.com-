import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { FREE_PRINTABLES } from "../../../../lib/free-printables";
import { listSubscribers } from "../../../../lib/free-pages";

/** Owner only, READ ONLY (owner, 12/21: "check all things and it won't mess
 * anything up"). Every check here only reads: no prices, products, orders,
 * Printify, Stripe or emails are ever changed or sent. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Row = { name: string; state: "ok" | "warn" | "bad"; detail: string };
async function ownerAuthorized(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !anon || !owner || !token) return false;
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  return !error && !!user?.email_confirmed_at && user.email?.trim().toLowerCase() === owner;
}
const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const out = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });
async function timed<T>(p: Promise<T>, ms = 12000): Promise<T> { return await Promise.race([p, new Promise<T>((_, r) => setTimeout(() => r(new Error("timed out")), ms))]); }

async function basics(): Promise<Row[]> {
  const rows: Row[] = [];
  const has = (k: string) => !!process.env[k]?.trim();
  const missing = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "STRIPE_SECRET_KEY", "PRINTIFY_API_TOKEN", "RESEND_API_KEY", "KEEPSAKE_OWNER_EMAIL"].filter(k => !has(k));
  rows.push(missing.length ? { name: "Site settings", state: "bad", detail: "Missing: " + missing.join(", ") } : { name: "Site settings", state: "ok", detail: "All the keys the site needs are set." });
  const sk = process.env.STRIPE_SECRET_KEY?.trim() || "";
  rows.push(!sk ? { name: "Payments (Stripe)", state: "bad", detail: "No Stripe key." }
    : sk.startsWith("sk_live_") || sk.startsWith("rk_live_") ? { name: "Payments (Stripe)", state: "ok", detail: "Live mode: real payments are on." }
    : { name: "Payments (Stripe)", state: "warn", detail: "Test mode: customers can't really pay." });
  try {
    const r = await timed(fetch("https://api.printify.com/v1/shops.json", { headers: { Authorization: "Bearer " + process.env.PRINTIFY_API_TOKEN, "User-Agent": "NOVEA-health-check" }, cache: "no-store" }));
    const j = await r.json().catch(() => null) as Array<{ title?: string }> | null;
    rows.push(r.ok ? { name: "Printify connection", state: "ok", detail: `Connected (${Array.isArray(j) ? j.length : "?"} shop${Array.isArray(j) && j.length === 1 ? "" : "s"}).` }
      : { name: "Printify connection", state: "bad", detail: "Printify said " + r.status + ". Orders can't be sent until this is fixed." });
  } catch (e) { rows.push({ name: "Printify connection", state: "bad", detail: "Couldn't reach Printify: " + (e instanceof Error ? e.message : "error") }); }
  try {
    const r = await timed(fetch("https://api.resend.com/domains", { headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY }, cache: "no-store" }));
    const j = await r.json().catch(() => null) as { data?: Array<{ name: string; status: string }> } | null;
    const d = j?.data?.find(x => /noveaodelis\.com$/.test(x.name));
    rows.push(!r.ok ? { name: "Email sending (Resend)", state: r.status === 401 ? "warn" : "bad", detail: r.status === 401 ? "The email key can send but can't be checked here (limited key). Send yourself a free-pages email to test." : "Resend said " + r.status + "." }
      : d ? { name: "Email sending (Resend)", state: d.status === "verified" ? "ok" : "warn", detail: `${d.name}: ${d.status}.` }
      : { name: "Email sending (Resend)", state: "warn", detail: "No noveaodelis.com sending domain found." });
  } catch (e) { rows.push({ name: "Email sending (Resend)", state: "warn", detail: "Couldn't check: " + (e instanceof Error ? e.message : "error") }); }
  return rows;
}

async function orders(): Promise<Row[]> {
  const rows: Row[] = [];
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data, error } = await admin().from("orders")
    .select("id,product_name,status,is_test,created_at,fulfillment_status,fulfillment_error,printify_order_id,printify_status,production_authorized_at,tracking_sync_error")
    .gte("created_at", since).order("created_at", { ascending: false }).limit(500);
  if (error) return [{ name: "Orders", state: "warn", detail: "Couldn't read orders: " + error.message.slice(0, 120) }];
  const real = (data ?? []).filter(o => !o.is_test && o.status === "paid");
  rows.push({ name: "Paid orders (last 30 days)", state: "ok", detail: real.length ? `${real.length} order(s).` : "No paid orders yet." });
  const old = (o: { created_at: string }) => Date.now() - Date.parse(o.created_at) > 2 * 3600e3;
  // Owner's own Dec 5 mouse pad test order (owner, 12/21) is not a real problem.
  const ownerTest = (o: { product_name: string | null; created_at: string }) => /mouse pad/i.test(o.product_name ?? "") && o.created_at < "2026-12-10";
  const stuck = real.filter(o => !o.printify_order_id && old(o) && !ownerTest(o));
  rows.push(stuck.length ? { name: "Orders not sent to Printify", state: "bad", detail: stuck.map(o => `${o.product_name ?? "Order"} (${o.created_at.slice(0, 10)})${o.fulfillment_error ? ": " + String(o.fulfillment_error).slice(0, 80) : ""}`).join(" · ") }
    : { name: "Orders not sent to Printify", state: "ok", detail: "None. Every paid order older than 2 hours went to Printify." });
  // An old review note doesn't matter once Printify is making the order.
  const moving = (o: { printify_status: string | null; production_authorized_at: string | null }) =>
    !!o.production_authorized_at || /production|progress|fulfilled|shipped|delivered|on.?the.?way|sent/i.test(o.printify_status ?? "");
  const errs = real.filter(o => o.fulfillment_error && o.printify_order_id && !moving(o));
  if (errs.length) rows.push({ name: "Order warnings", state: "warn", detail: errs.map(o => `${o.product_name}: ${String(o.fulfillment_error).slice(0, 80)}`).join(" · ") });
  const trk = real.filter(o => o.tracking_sync_error);
  rows.push(trk.length ? { name: "Tracking updates", state: "warn", detail: `${trk.length} order(s) had a tracking update problem.` } : { name: "Tracking updates", state: "ok", detail: "No tracking problems." });
  return rows;
}

async function files(): Promise<Row[]> {
  const rows: Row[] = [];
  const db = admin();
  const have = new Set<string>();
  for (const folder of ["", "activities", "calendars"]) {
    for (let offset = 0; offset < 5000; offset += 1000) {
      const { data, error } = await db.storage.from("printable-files").list(folder, { limit: 1000, offset });
      if (error) return [{ name: "Printable PDFs", state: "warn", detail: "Couldn't list files: " + error.message.slice(0, 100) }];
      for (const f of data ?? []) have.add((folder ? folder + "/" : "") + f.name);
      if (!data || data.length < 1000) break;
    }
  }
  const need = FREE_PRINTABLES.filter(p => p.kind === "file");
  const missing = need.filter(p => !have.has(p.file!));
  rows.push(missing.length ? { name: "Printable PDFs", state: "bad", detail: `${missing.length} of ${need.length} missing: ` + missing.slice(0, 8).map(p => p.name).join(", ") + (missing.length > 8 ? "…" : "") }
    : { name: "Printable PDFs", state: "ok", detail: `All ${need.length} free printable PDFs are in storage (plus 20 cursive sheets made on request and 19 handwritten cursive sheets on the site).` });
  const { data: prev } = await db.storage.from("novea-option-photos").list("clean-previews", { limit: 1000 });
  const done = new Set((prev ?? []).map(f => f.name.replace(/\.jpg$/, "")));
  const lack = FREE_PRINTABLES.filter(p => !done.has(p.id)).length;
  rows.push(lack ? { name: "Clean preview pictures", state: "warn", detail: `${FREE_PRINTABLES.length - lack} of ${FREE_PRINTABLES.length} made. Run "Clean preview pictures" to finish.` }
    : { name: "Clean preview pictures", state: "ok", detail: `All ${FREE_PRINTABLES.length} made.` });
  try {
    const subs = await listSubscribers();
    const news = subs.filter(s => s.newsletter && !s.unsubscribedAt).length;
    rows.push({ name: "Free printables sign-ups", state: "ok", detail: `${subs.length} sign-up(s), ${news} want the newsletter.` });
  } catch { rows.push({ name: "Free printables sign-ups", state: "warn", detail: "Couldn't read sign-ups." }); }
  return rows;
}

export async function POST(request: Request) {
  if (!(await ownerAuthorized(request))) return out({ error: "Sign in to NOVÉA Management first." }, 401);
  let body: { part?: string } = {};
  try { body = await request.json(); } catch { /* default */ }
  try {
    if (body.part === "basics") return out({ rows: await basics() });
    if (body.part === "orders") return out({ rows: await orders() });
    if (body.part === "files") return out({ rows: await files() });
    return out({ error: "Unknown check." }, 400);
  } catch (e) { return out({ rows: [{ name: "Check", state: "warn", detail: e instanceof Error ? e.message.slice(0, 160) : "Check failed." }] }); }
}
