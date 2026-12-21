import "server-only";
import { NextResponse } from "next/server";
import { readToken, readSubscriber, saveSubscriber } from "../../../../lib/free-pages";

/** One-click unsubscribe from NOVÉA free-page and newsletter emails. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handle(request: Request) {
  const t = new URL(request.url).searchParams.get("t") || "";
  const ok = readToken(t, "u");
  if (ok) {
    const s = await readSubscriber(ok.email);
    if (s && !s.unsubscribedAt) await saveSubscriber({ ...s, newsletter: false, unsubscribedAt: new Date().toISOString() }).catch(() => {});
  }
  return ok;
}
export async function POST(request: Request) {
  await handle(request);
  return NextResponse.json({ ok: true });
}
export async function GET(request: Request) {
  const ok = await handle(request);
  const msg = ok ? "You're unsubscribed. You won't get more emails from NOVÉA ODELIS." : "This unsubscribe link isn't valid.";
  return new NextResponse(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>NOVÉA ODELIS</title>
<div style="font-family:Georgia,serif;max-width:520px;margin:60px auto;padding:0 20px;color:#3a2a31;text-align:center">
<h1 style="color:#652C46">NOVÉA ODELIS</h1><p style="font-family:Arial,sans-serif;font-size:16px">${msg}</p>
<p><a href="/" style="color:#652C46;font-family:Arial,sans-serif">Back to noveaodelis.com</a></p></div>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
