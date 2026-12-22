import "server-only";
import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { BULK_MIN, bulkEach, bulkPct, money } from "../../../lib/bulk-pricing";
import { sendOwnerAlert } from "../../../lib/owner-alerts";

/** Bulk order REQUESTS (owner, 12/21). No payment, no Printify order: the
 * owner reads each request and replies with a confirmed quote. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUCKET = "bulk-requests";
const MAX = 35 * 1024 * 1024;
const TYPES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  "image/png": { ext: "png", magic: b => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/jpeg": { ext: "jpg", magic: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "application/pdf": { ext: "pdf", magic: b => b.subarray(0, 5).toString() === "%PDF-" },
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const out = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });
const txt = (v: unknown, max: number) => typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 24);

type F = { name: string; email: string; phone: string; product: string; option: string; variant: string; qty: number; sizes: string; needBy: string; notes: string; priceCents: number; fileType: string; fileSize: number };
function read(b: Record<string, unknown>): F | string {
  const f: F = {
    name: txt(b.name, 100), email: txt(b.email, 200).toLowerCase(), phone: txt(b.phone, 40),
    product: txt(b.product, 160), option: txt(b.option, 160), variant: /^\d{1,9}$/.test(String(b.variant ?? "")) ? String(b.variant) : "",
    qty: Number(b.qty), sizes: txt(b.sizes, 600), needBy: /^\d{4}-\d{2}-\d{2}$/.test(String(b.needBy ?? "")) ? String(b.needBy) : "",
    notes: txt(b.notes, 1500), priceCents: Number.isSafeInteger(b.priceCents) && Number(b.priceCents) >= 99 && Number(b.priceCents) <= 100000 ? Number(b.priceCents) : 0,
    fileType: typeof b.fileType === "string" ? b.fileType : "", fileSize: Number(b.fileSize) || 0,
  };
  if (f.name.length < 2) return "Please enter your name.";
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i.test(f.email)) return "Please enter a valid email.";
  if (f.product.length < 2) return "Please tell us which product.";
  if (!Number.isSafeInteger(f.qty) || f.qty < BULK_MIN || f.qty > 5000) return `Bulk orders start at ${BULK_MIN} items.`;
  if (f.fileType && (!TYPES[f.fileType] || f.fileSize < 500 || f.fileSize > MAX)) return "Your design must be a PNG, JPG or PDF under 35 MB.";
  return f;
}
function store() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && service ? createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export async function POST(request: Request) {
  const admin = store();
  if (!admin) return out({ error: "Bulk requests are not available right now." }, 503);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return out({ error: "Invalid request." }, 400);
  if (txt(body.website, 50)) return out({ success: true, id: randomUUID() }); // spam trap
  const f = read(body);
  if (typeof f === "string") return out({ error: f }, 400);
  const who = hash(f.email);
  const bucket = admin.storage.from(BUCKET);

  if (body.stage === "init") {
    const { error: e1 } = await admin.storage.getBucket(BUCKET);
    if (e1) {
      const { error: e2 } = await admin.storage.createBucket(BUCKET, { public: false, fileSizeLimit: MAX });
      if (e2 && !/exist/i.test(e2.message)) return out({ error: "Bulk requests are not available right now." }, 503);
    }
    const { data: mine } = await bucket.list("records/" + who, { limit: 100 });
    const today = new Date().toISOString().slice(0, 10);
    if ((mine ?? []).filter(o => o.name.startsWith(today)).length >= 5)
      return out({ error: "That's 5 requests today. Please email us instead." }, 429);
    const id = randomUUID();
    if (!f.fileType) return out({ success: true, id });
    const path = `files/${who}/${id}.${TYPES[f.fileType].ext}`;
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error || !data?.token) return out({ error: "Could not prepare the upload. Please try again." }, 503);
    return out({ success: true, id, path: data.path || path, token: data.token });
  }
  if (body.stage !== "finalize" || typeof body.id !== "string" || !uuid.test(body.id)) return out({ error: "Invalid request." }, 400);
  const id = body.id;
  let file: string | null = null;
  if (f.fileType) {
    const path = `files/${who}/${id}.${TYPES[f.fileType].ext}`;
    const { data, error } = await bucket.download(path);
    if (error || !data) return out({ error: "The design upload didn't finish. Please try again." }, 409);
    const bytes = Buffer.from(await data.arrayBuffer());
    if (bytes.length !== f.fileSize || !TYPES[f.fileType].magic(bytes)) { await bucket.remove([path]); return out({ error: "That file doesn't look like a PNG, JPG or PDF." }, 400); }
    file = path;
  }
  const at = new Date().toISOString();
  const pct = bulkPct(f.qty);
  const each = f.priceCents ? bulkEach(f.priceCents, f.qty) : 0;
  const record = { id, at, status: "new", ...f, file, discountPct: pct, estimateEachCents: each, estimateTotalCents: each * f.qty };
  const { error } = await bucket.upload(`records/${who}/${at.slice(0, 10)}_${id}.json`,
    new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }), { contentType: "application/json", upsert: false });
  if (error) return out({ error: "Could not save your request. Please try again." }, 503);
  const est = each ? `Estimate shown to customer: ${money(each)} each (${pct}% off ${money(f.priceCents)}), ${money(each * f.qty)} total.` : "No price estimate (product price unknown).";
  await sendOwnerAlert(`Bulk request: ${f.qty} × ${f.product}`,
    `${f.name} <${f.email}>${f.phone ? " · " + f.phone : ""}\nProduct: ${f.product}${f.option ? " — " + f.option : ""}${f.variant ? " (variant " + f.variant + ")" : ""}\nQuantity: ${f.qty}\nSizes/colors: ${f.sizes || "(not given)"}\nNeeded by: ${f.needBy || "(not given)"}\nDesign file: ${file ? "attached (see admin)" : "none"}\nNotes: ${f.notes || "(none)"}\n\n${est}\nCheck your $5-per-item profit in Fix a product before you confirm.\n\nSee it at https://noveaodelis.com/admin/bulk-requests`, "bulk-" + id);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (apiKey) {
    const from = process.env.NOVEA_FREE_PAGES_FROM?.trim() || "NOVÉA ODELIS <hello@mail.noveaodelis.com>";
    const text = `Hi ${f.name},\n\nThanks for your bulk order request: ${f.qty} × ${f.product}${f.option ? " (" + f.option + ")" : ""}.\n${each ? `Your estimate: about ${money(each)} each, ${money(each * f.qty)} total, with free U.S. shipping. ` : ""}We will email you a confirmed quote and how to pay within 2 business days. Nothing has been charged.\n\nNOVÉA ODELIS · noveaodelis.com`;
    await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": "novea-bulk-copy-" + id },
      body: JSON.stringify({ from, to: [f.email], subject: "We got your bulk order request", text }), signal: AbortSignal.timeout(10000) }).catch(() => null);
  }
  return out({ success: true, id, eachCents: each, pct });
}
