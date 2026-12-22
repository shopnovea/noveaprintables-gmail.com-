import "server-only";
import { NextResponse } from "next/server";
import { cleanEmail, readSubscriber, saveSubscriber } from "../../../lib/free-pages";

/** Footer "Join our newsletter": save the email as a newsletter subscriber. No email is sent yet. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  let body: { email?: unknown; website?: unknown } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  // Hidden "website" field: real people leave it empty; bots fill it in.
  if (typeof body.website === "string" && body.website.trim()) return NextResponse.json({ ok: true }, { headers: noStore });
  const email = cleanEmail(body.email);
  if (!email) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400, headers: noStore });
  try {
    const existing = await readSubscriber(email);
    await saveSubscriber({ ...(existing ?? {}), email, joinedAt: existing?.joinedAt ?? new Date().toISOString(), sends: existing?.sends ?? 0, newsletter: true, unsubscribedAt: undefined });
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (e) {
    console.error("newsletter signup failed", e);
    return NextResponse.json({ error: "Sorry, that didn't work. Please try again in a few minutes." }, { status: 502, headers: noStore });
  }
}
