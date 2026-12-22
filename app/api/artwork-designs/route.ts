import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { COLORING_DESIGNS } from "../../../lib/coloring-designs";
import { READY_DESIGNS } from "../../../lib/ready-designs";
import { parseMerchType } from "../../../lib/merch-product-type";

/** Which coloring pages went into a checkout design (owner 12/21: track
 * artist sales). A note kept beside the order: it never changes prices,
 * checkout, payment checks or production. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUCKET = "artwork-designs";
const out = (j: unknown, status = 200) => NextResponse.json(j, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return out({ error: "unavailable" }, 503);
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return out({ error: "sign in" }, 401);
  const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user } } = await auth.auth.getUser(token);
  if (!user) return out({ error: "sign in" }, 401);
  const b = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!b || typeof b.artworkId !== "string" || !uuid.test(b.artworkId) || typeof b.productType !== "string" ||
      (b.productType !== "mouse-pad" && !parseMerchType(b.productType)) || !Array.isArray(b.designs))
    return out({ error: "invalid" }, 400);
  const known = new Set([...COLORING_DESIGNS.map(d => d.id), ...READY_DESIGNS.map(d => "ready:" + d.id)]);
  const designs = [...new Set(b.designs.filter((d): d is string => typeof d === "string" && known.has(d)))].slice(0, 20);
  if (!designs.length) return out({ success: true, recorded: false });
  const price = Number(b.priceCents);
  const record = { artworkId: b.artworkId, productType: b.productType, buyer: user.id, designs, testMode: b.testMode === true,
    shownPriceCents: Number.isSafeInteger(price) && price >= 99 && price <= 100000 ? price : null, at: new Date().toISOString() };
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: e1 } = await admin.storage.getBucket(BUCKET);
  if (e1) await admin.storage.createBucket(BUCKET, { public: false }).catch(() => null);
  await admin.storage.from(BUCKET).upload(`${user.id}/${b.artworkId}.json`,
    new Blob([JSON.stringify(record)], { type: "application/json" }), { contentType: "application/json", upsert: true });
  return out({ success: true, recorded: true });
}
