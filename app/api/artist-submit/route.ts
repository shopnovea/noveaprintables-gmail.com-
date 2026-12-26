import "server-only";
import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { AGREEMENT_VERSION, ARTIST_SHARE, agreementText } from "../../../lib/artist-agreement";
import { sendOwnerAlert } from "../../../lib/owner-alerts";

/** Artist art submissions (owner, 12/21). Files go straight from the
 * browser into PRIVATE storage with a one-time signed upload, then are
 * checked here. Nothing is published, priced or sold automatically: the
 * owner reviews every picture. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUCKET = "artist-submissions";
const MAX = 35 * 1024 * 1024;
const TYPES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  "image/png": { ext: "png", magic: b => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/jpeg": { ext: "jpg", magic: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "application/pdf": { ext: "pdf", magic: b => b.subarray(0, 5).toString() === "%PDF-" },
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const out = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });
const txt = (v: unknown, max: number) => typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
const emailOk = (e: string) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(e);
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 24);

function store() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return null;
  return createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
}

type Fields = { kind: "lineart" | "color"; name: string; email: string; credit: string; title: string; note: string; signature: string; type: string; size: number; payTo: string };
function readFields(b: Record<string, unknown>): Fields | string {
  const f: Fields = {
    kind: b.kind === "color" ? "color" : "lineart",
    name: txt(b.name, 100), email: txt(b.email, 200).toLowerCase(), credit: txt(b.credit, 80),
    title: txt(b.title, 100), note: txt(b.note, 600), signature: txt(b.signature, 100),
    payTo: txt(b.payTo, 200),
    type: typeof b.type === "string" ? b.type : "", size: Number(b.size),
  };
  if (f.name.length < 2) return "Please enter your name.";
  if (!emailOk(f.email)) return "Please enter a valid email.";
  if (f.title.length < 2) return "Please give your picture a title.";
  if (!TYPES[f.type]) return "Please send a PNG, JPG or PDF file.";
  if (!Number.isSafeInteger(f.size) || f.size < 1000 || f.size > MAX) return "The file must be under 35 MB.";
  if (b.adult !== true || b.owns !== true || b.agree !== true) return "Please tick all three boxes.";
  if (f.signature.toLowerCase() !== f.name.toLowerCase()) return "Please type your full name exactly as above to sign.";
  return f;
}

export async function POST(request: Request) {
  const admin = store();
  if (!admin) return out({ error: "Submissions are not available right now." }, 503);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return out({ error: "Invalid request." }, 400);
  if (txt(body.website, 50)) return out({ success: true, id: randomUUID() }); // spam trap
  const f = readFields(body);
  if (typeof f === "string") return out({ error: f }, 400);
  const who = hash(f.email);
  const bucket = admin.storage.from(BUCKET);

  if (body.stage === "init") {
    const { error: e1 } = await admin.storage.getBucket(BUCKET);
    if (e1) {
      const { error: e2 } = await admin.storage.createBucket(BUCKET, { public: false, fileSizeLimit: MAX });
      if (e2 && !/exist/i.test(e2.message)) return out({ error: "Submissions are not available right now." }, 503);
    }
    // At most 10 pictures per email per day.
    const { data: mine } = await bucket.list("records/" + who, { limit: 100 });
    const today = new Date().toISOString().slice(0, 10);
    if ((mine ?? []).filter(o => o.name.startsWith(today)).length >= 10)
      return out({ error: "That's 10 pictures today. Please send more tomorrow." }, 429);
    const id = randomUUID();
    const path = `files/${who}/${id}.${TYPES[f.type].ext}`;
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error || !data?.token) return out({ error: "Could not prepare the upload. Please try again." }, 503);
    return out({ success: true, id, path: data.path || path, token: data.token });
  }

  if (body.stage !== "finalize" || typeof body.id !== "string" || !uuid.test(body.id))
    return out({ error: "Invalid request." }, 400);
  const id = body.id;
  const path = `files/${who}/${id}.${TYPES[f.type].ext}`;
  const { data: file, error } = await bucket.download(path);
  if (error || !file) return out({ error: "The upload didn't finish. Please try again." }, 409);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length !== f.size || !TYPES[f.type].magic(bytes)) {
    await bucket.remove([path]);
    return out({ error: "That file doesn't look like a PNG, JPG or PDF." }, 400);
  }
  const at = new Date().toISOString();
  const record = {
    id, at, status: "new", kind: f.kind, name: f.name, email: f.email, credit: f.credit || f.name, title: f.title, note: f.note, payTo: f.payTo,
    file: path, type: f.type, size: f.size, agreementVersion: AGREEMENT_VERSION, share: ARTIST_SHARE,
    signedAs: f.signature, confirmed: { adult18UsResident: true, ownWork: true, agreed: true },
    ipHash: hash((request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() + "novea"),
  };
  const { error: saveError } = await bucket.upload(`records/${who}/${at.slice(0, 10)}_${id}.json`,
    new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }), { contentType: "application/json", upsert: false });
  if (saveError) return out({ error: "Could not save your submission. Please try again." }, 503);

  // Owner 12/26: several pictures can be sent at once. Each is saved as its
  // own submission; the emails go out once, with the last picture, listing all.
  const quiet = body.quiet === true;
  const batch = Array.isArray(body.batchTitles)
    ? (body.batchTitles as unknown[]).slice(0, 10).map(t => txt(t, 100)).filter(t => t.length >= 2) : [];
  const titles = batch.length > 1 ? batch : [f.title];
  const list = titles.map(t => `"${t}"`).join(", ");
  if (quiet) return out({ success: true, id });

  await sendOwnerAlert(titles.length > 1 ? `New artist submissions (${titles.length}): ${f.name}` : "New artist submission: " + f.title,
    titles.length > 1 ? `${f.name} <${f.email}> sent ${titles.length} pictures: ${list}.\nCredit as: ${record.credit}\nSigned the Artist Agreement v${AGREEMENT_VERSION}.\n\nReview them at https://noveaodelis.com/admin/artists` :
    `${f.name} <${f.email}> sent "${f.title}", ${f.kind === "color" ? "a finished color design" : "line art for coloring"} (${Math.round(f.size / 1024)} KB, ${f.type}).\nCredit as: ${record.credit}\nNote: ${f.note || "(none)"}\nSigned the Artist Agreement v${AGREEMENT_VERSION}.\n\nReview it at https://noveaodelis.com/admin/artists`, "artist-" + id);

  // The artist's copy of what they signed.
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (apiKey) {
    const from = process.env.NOVEA_FREE_PAGES_FROM?.trim() || "NOVÉA ODELIS <hello@mail.noveaodelis.com>";
    const text = `Hi ${f.name},\n\nThank you for sending ${titles.length > 1 ? titles.length + " pictures (" + list + ")" : '"' + f.title + '"'} to NOVÉA ODELIS! We review every picture and will email you either way.\n\nHere is a copy of the agreement you signed on ${at.slice(0, 10)} as "${f.signature}":\n\n${agreementText()}\n\nNOVÉA ODELIS · noveaodelis.com`;
    await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": "novea-artist-copy-" + id },
      body: JSON.stringify({ from, to: [f.email], subject: titles.length > 1 ? `We got your ${titles.length} pictures` : "We got your art: " + f.title, text }),
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
  }
  return out({ success: true, id });
}
