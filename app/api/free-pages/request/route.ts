import "server-only";
import { NextResponse } from "next/server";
import { cleanEmail, cleanWant, readSubscriber, saveSubscriber, sendDownloadEmail } from "../../../../lib/free-pages";

/** Free coloring pages: save the email, then email a download link. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  let body: { email?: unknown; newsletter?: unknown; website?: unknown; want?: unknown } = {};
  try { body = await request.json(); } catch { /* checked below */ }
  // Hidden "website" field: real people leave it empty; bots fill it in.
  if (typeof body.website === "string" && body.website.trim()) return NextResponse.json({ ok: true }, { headers: noStore });
  const email = cleanEmail(body.email);
  if (!email) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400, headers: noStore });
  const want = cleanWant(body.want);
  const now = new Date();
  const existing = await readSubscriber(email);
  // One email per address every 10 minutes, so the form can't be used to flood an inbox.
  // (A different choice of printables can be sent right away.)
  if (existing?.lastSentAt && (existing.lastWant ?? "coloring") === want.join(",") && now.getTime() - Date.parse(existing.lastSentAt) < 10 * 60 * 1000)
    return NextResponse.json({ ok: true, already: true }, { headers: noStore });
  const newsletter = body.newsletter === true;
  try {
    await saveSubscriber({
      email, joinedAt: existing?.joinedAt ?? now.toISOString(),
      newsletter: newsletter || (!!existing?.newsletter && !existing.unsubscribedAt),
      lastSentAt: now.toISOString(), sends: (existing?.sends ?? 0) + 1,
      unsubscribedAt: newsletter ? undefined : existing?.unsubscribedAt, lastWant: want.join(","),
    });
    const origin = new URL(request.url).origin.includes("localhost") ? new URL(request.url).origin : "https://noveaodelis.com";
    await sendDownloadEmail(email, origin, want);
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch (e) {
    console.error("free pages request failed", e);
    return NextResponse.json({ error: "Sorry, we couldn't send the email right now. Please try again in a few minutes." }, { status: 502, headers: noStore });
  }
}
