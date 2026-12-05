import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog } from "../../../lib/keepsake-approved-merch";
import { getFulfillmentMode, getKeepsakeMode, KEEPSAKE_PRODUCTS } from "../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const disabled = () => NextResponse.json({ enabled: false }, {
    headers: { "Cache-Control": "private, no-store" }
  });
  if (process.env.MERCH_CHECKOUT_ENABLED !== "true" ||
      getKeepsakeMode() !== "live" || getFulfillmentMode() !== "manual" ||
      !process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_")) return disabled();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return disabled();
  try {
    const approved = getApprovedMerchCatalog();
    const titles = [...new Set(approved.map(v => v.title))];
    if (approved.length !== 50 || titles.length !== 20) return disabled();
    const admin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: mouse, error: mouseError } = await admin.from("products")
      .select("seller_id").eq("id", KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
    if (mouseError || !mouse?.seller_id) return disabled();
    const { data: products, error } = await admin.from("products")
      .select("title,status,price").eq("seller_id", mouse.seller_id).in("title", titles);
    if (error || !products || products.length !== titles.length) return disabled();
    const available = titles.every(title => {
      const records = products.filter(p => p.title === title);
      const prices = approved.filter(v => v.title === title).map(v => v.itemPriceCents);
      return records.length === 1 && records[0].status === "active" &&
        Number.isFinite(Number(records[0].price)) &&
        Math.round(Number(records[0].price) * 100) === Math.min(...prices);
    });
    return NextResponse.json({ enabled: available }, {
      headers: { "Cache-Control": "private, no-store" }
    });
  } catch { return disabled(); }
}
