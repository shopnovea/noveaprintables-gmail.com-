import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { DRAFT_PRODUCTS } from "../../../../lib/keepsake-draft-products";
import { KEEPSAKE_PROPOSED_RETAIL } from "../../../../lib/keepsake-proposed-retail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!owner || !url || !anonKey || !serviceKey || !token) {
    return NextResponse.json({ error: "Owner registration is not configured." }, { status: 401, headers });
  }
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) {
    return NextResponse.json({ error: "Owner authorization required." }, { status: 403, headers });
  }

  // Owner-initiated, idempotent bulk registration. No Stripe or Printify writes.
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: original, error: originalError } = await db.from("products")
    .select("id,seller_id,title,status")
    .eq("id", KEEPSAKE_PRODUCTS["mouse-pad"].productId)
    .single();
  if (originalError || !original?.seller_id) {
    return NextResponse.json({ error: "Existing mouse pad product could not be verified." }, { status: 503, headers });
  }

  // Newly conditionally approved styles are drafts only, never live checkout.
  // Reject stale or misconfigured prices before registering any new records.
  const proposed = KEEPSAKE_PROPOSED_RETAIL.filter(p => p.status === "suggested-draft-price");
  if (proposed.length !== 15 || proposed.some(p => {
    const row = DRAFT_PRODUCTS.find(d => d.title === p.title);
    const minPrice = Math.min(...p.variants.map(v => v.suggestedRetailCents));
    return !row || !p.variants.length || row.priceCents !== minPrice ||
      p.variants.some(v => !Number.isSafeInteger(v.suggestedRetailCents) ||
        v.suggestedRetailCents < 100 || !Number.isSafeInteger(v.supplierCostCents) ||
        v.supplierCostCents <= 0 || !Number.isSafeInteger(v.estimatedUsShippingCents) ||
        v.estimatedUsShippingCents < 0 || v.suggestedRetailCents -
        v.supplierCostCents -
        (Math.round((v.suggestedRetailCents + v.estimatedUsShippingCents) * 0.029) + 30) < 500);
  })) return NextResponse.json({ error: "Draft price review requires reconciliation. No products changed." }, { status: 409, headers });

  const titles = DRAFT_PRODUCTS.map(p => p.title);
  if (new Set(titles).size !== titles.length || titles.some(title => !title || title === original.title)) {
    return NextResponse.json({ error: "Draft registration catalog needs review." }, { status: 503, headers });
  }
  const { data: current, error: queryError } = await db.from("products")
    .select("id,title,status").eq("seller_id", original.seller_id).in("title", titles);
  if (queryError) {
    return NextResponse.json({ error: "Could not compare current product records." }, { status: 503, headers });
  }
  const existing = new Set((current ?? []).map(p => p.title));
  // Never insert zero-value or invented placeholder prices. The database
  // enforces positive prices; unpriced designs remain visible only in the editor.
  const eligible = DRAFT_PRODUCTS.filter(p => Number.isSafeInteger(p.priceCents) && p.priceCents > 0);
  const missing = eligible.filter(p => !existing.has(p.title));
  const skippedUnpriced = DRAFT_PRODUCTS.length - eligible.length;
  if (missing.length === 0) {
    return NextResponse.json({ success: true, created: 0, alreadyRegistered: existing.size, total: DRAFT_PRODUCTS.length, skippedUnpriced, draftOnly: true, checkoutEnabled: false }, { headers });
  }

  const payload = missing.map(p => ({
    seller_id: original.seller_id, title: p.title, category: p.category, price: p.priceCents / 100, status: "draft",
  }));
  const { data: inserted, error: insertError } = await db.from("products")
    .insert(payload).select("id,title,status");
  if (insertError) {
    // No unverified schema alteration or partial fallback inserts.
    return NextResponse.json({ error: "Draft registration was rejected by database requirements. No fallback changes attempted.", code: insertError.code ?? "unknown", reason: String(insertError.message ?? "Unknown database error").slice(0, 450), hint: String(insertError.hint ?? "").slice(0, 250) }, { status: 409, headers });
  }
  return NextResponse.json({
    success: true, created: inserted?.length ?? 0, alreadyRegistered: existing.size,
    total: DRAFT_PRODUCTS.length, skippedUnpriced, draftOnly: true, checkoutEnabled: false,
  }, { headers });
}
