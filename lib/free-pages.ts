import "server-only";
import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { COLORING_DESIGNS } from "./coloring-designs";

/** Free NOVÉA coloring pages, given by email (owner plan, 12/21).
 * Same repaired, transparent pages the Creative Studio colors. */
export const FREE_PAGES: { id: string; name: string }[] = [
  // Valentine's pages first (owner 12/22): printable as well as online.
  ...COLORING_DESIGNS.filter(d => d.category === "Valentine's").map(d => ({ id: d.id, name: d.name })),
  ...COLORING_DESIGNS.filter(d => d.category === "St. Patrick's Day").map(d => ({ id: d.id, name: d.name })),
  { id: "butterfly-garden", name: "Butterfly Garden" },
  { id: "christmas-bells-and-blooms", name: "Christmas Bells and Blooms" },
  { id: "christmas-cottage-2026", name: "Christmas Cottage" },
  { id: "christmas-magic", name: "Christmas Magic" },
  { id: "christmas-tree-companions", name: "Christmas Tree Companions" },
  { id: "christmas-woodland-friends-2026", name: "Christmas Woodland Friends" },
  { id: "cozy-cat-reading-nook", name: "Cozy Cat Reading Nook" },
  { id: "cozy-deer-family", name: "Cozy Deer Family" },
  { id: "cozy-fireplace-sleeping-cat", name: "Cozy Fireplace & Sleeping Cat" },
  { id: "cozy-winter-bunny", name: "Cozy Winter Bunny" },
  { id: "cozy-winter-cottage", name: "Cozy Winter Cottage" },
  { id: "midnight-village-fireworks", name: "Midnight Village Fireworks" },
  { id: "new-years-celebration-2026", name: "New Year's Celebration" },
  { id: "new-years-eve-fireworks-2026", name: "New Year's Eve Fireworks" },
  { id: "snowy-holiday-bakery", name: "Snowy Holiday Bakery" },
  { id: "snowy-log-cabin", name: "Snowy Log Cabin" },
  { id: "winter-woodland-fox", name: "Winter Woodland Fox" },
  { id: "woodland-fox", name: "Woodland Fox" },
];
export const freePageFile = (id: string) => `creative-studio/designs/v2/${id}.png`;
export const LINK_DAYS = 7;
export { WANT_OPTIONS, cleanWant, type Want } from "./free-pages-options";
import { WANT_OPTIONS, type Want } from "./free-pages-options";

function secret() {
  const s = process.env.FREE_DOWNLOAD_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Downloads are not configured.");
  return "novea-free-pages-v1:" + s;
}
const b64 = (b: Buffer) => b.toString("base64url");

/** Signed link token. kind d = download (expires), u = unsubscribe (no expiry). */
export function makeToken(kind: "d" | "u", email: string, days = LINK_DAYS) {
  const exp = kind === "d" ? Math.floor(Date.now() / 1000) + days * 86400 : 0;
  const body = b64(Buffer.from(JSON.stringify({ k: kind, e: email, x: exp })));
  const sig = b64(createHmac("sha256", secret()).update(body).digest());
  return body + "." + sig;
}
export function readToken(token: string, kind: "d" | "u"): { email: string; exp: number } | null {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig || body.length > 600) return null;
  const want = createHmac("sha256", secret()).update(body).digest();
  let got: Buffer;
  try { got = Buffer.from(sig, "base64url"); } catch { return null; }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const j = JSON.parse(Buffer.from(body, "base64url").toString()) as { k: string; e: string; x: number };
    if (j.k !== kind || typeof j.e !== "string") return null;
    if (kind === "d" && !(j.x > Date.now() / 1000)) return null;
    return { email: j.e, exp: j.x };
  } catch { return null; }
}

export const cleanEmail = (v: unknown) => {
  const e = typeof v === "string" ? v.trim().toLowerCase() : "";
  return e.length <= 254 && /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(e) ? e : "";
};

/** One private file per subscriber, so simultaneous sign-ups never overwrite each other. */
const BUCKET = "novea-private-pricing";
const DIR = "internal/free-page-subscribers";
export type Subscriber = { email: string; newsletter: boolean; joinedAt: string; lastSentAt?: string; sends?: number; unsubscribedAt?: string; lastWant?: string };
function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) throw new Error("Storage is not configured.");
  return createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
}
const fileFor = (email: string) => `${DIR}/${createHash("sha256").update(email).digest("hex")}.json`;
export async function readSubscriber(email: string): Promise<Subscriber | null> {
  try {
    const { data } = await admin().storage.from(BUCKET).download(fileFor(email));
    return data ? JSON.parse(await data.text()) as Subscriber : null;
  } catch { return null; }
}
export async function saveSubscriber(s: Subscriber) {
  const { error } = await admin().storage.from(BUCKET).upload(fileFor(s.email),
    new Blob([JSON.stringify(s)], { type: "application/json" }),
    { upsert: true, cacheControl: "0", contentType: "application/json" });
  if (error) throw new Error("Could not save the sign-up.");
}
export async function listSubscribers(): Promise<Subscriber[]> {
  const out: Subscriber[] = [];
  const store = admin().storage.from(BUCKET);
  for (let offset = 0; offset < 20000; offset += 1000) {
    const { data } = await store.list(DIR, { limit: 1000, offset });
    if (!data?.length) break;
    for (let i = 0; i < data.length; i += 20) {
      const part = await Promise.all(data.slice(i, i + 20).map(async f => {
        try { const { data: b } = await store.download(`${DIR}/${f.name}`); return b ? JSON.parse(await b.text()) as Subscriber : null; }
        catch { return null; }
      }));
      for (const s of part) if (s?.email) out.push(s);
    }
    if (data.length < 1000) break;
  }
  return out.sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
}

export async function sendDownloadEmail(email: string, origin: string, want: Want[] = ["coloring"], ids: string[] = []) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new Error("Email is not configured.");
  const from = process.env.NOVEA_FREE_PAGES_FROM?.trim() || "NOVÉA ODELIS <hello@mail.noveaodelis.com>";
  const link = `${origin}/free-coloring-pages/download?want=${want.join(",")}${ids.length ? "&pick=" + encodeURIComponent(ids.join(",")) : ""}&t=${encodeURIComponent(makeToken("d", email))}`;
  const chosen = WANT_OPTIONS.filter(o => want.includes(o.id)).map(o => o.label.toLowerCase());
  const chosenText = chosen.length > 1 ? chosen.slice(0, -1).join(", ") + " and " + chosen[chosen.length - 1] : chosen[0];
  const unsub = `${origin}/api/free-pages/unsubscribe?t=${encodeURIComponent(makeToken("u", email))}`;
  const address = process.env.NOVEA_POSTAL_ADDRESS?.trim();
  const plum = "#652C46";
  const html = `<div style="font-family:Georgia,serif;color:#3a2a31;max-width:560px;margin:auto">
<h1 style="color:${plum};font-size:26px">Your free printables are ready</h1>
<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">Thank you for joining NOVÉA ODELIS! Click below to download your free ${chosenText}. The link works for ${LINK_DAYS} days.</p>
<p><a href="${link}" style="background:${plum};color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-family:Arial,sans-serif;font-weight:bold;display:inline-block">Get my printables</a></p>
<p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6">Love what you colored? Color online at <a href="${origin}/creative-studio/gallery" style="color:${plum}">noveaodelis.com</a> and put it on a mug, tote, ornament and more.</p>
<p style="font-family:Arial,sans-serif;font-size:12px;color:#7a6670;line-height:1.5">Free for personal use. Please don't resell or share the files.<br>
You're receiving this because you asked for free coloring pages at noveaodelis.com. <a href="${unsub}" style="color:#7a6670">Unsubscribe</a>${address ? `<br>NOVÉA ODELIS · ${address.replace(/[<>&]/g, "")}` : ""}</p></div>`;
  const text = `Your free NOVÉA printables are ready (link works ${LINK_DAYS} days):\n${link}\n\nFree for personal use.\nUnsubscribe: ${unsub}${address ? `\nNOVÉA ODELIS · ${address}` : ""}`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [email], subject: "Your free NOVÉA printables 🎨", html, text,
      headers: { "List-Unsubscribe": `<${unsub}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error("Email could not be sent (" + r.status + ").");
}
