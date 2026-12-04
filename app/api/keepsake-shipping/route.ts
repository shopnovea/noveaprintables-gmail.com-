import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../lib/printify";
import { getKeepsakeProduct } from "../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const methods = ["economy", "standard", "priority", "express"] as const;
type Method = typeof methods[number];
type Rate = { method: Method; supplierCents: number; deliveryDays: { from: number; to: number } | null };
const headers = { "Cache-Control": "private, no-store" };
function reply(data: unknown, status = 200) { return NextResponse.json(data, { status, headers }); }
async function read(path: string) {
  const { token } = getPrintifyConfig();
  const response = await fetch(`https://api.printify.com/v2${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Printify HTTP ${response.status} at ${path}`);
  return await response.json();
}
export async function GET(request: Request) {
  let authorized = false;
  try {
    const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!owner || !url || !key || !token) return reply({ error: "Unauthorized" }, 401);
    const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error } = await auth.auth.getUser(token);
    if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) return reply({ error: "Forbidden" }, 403);
    authorized = true;
    const params = new URL(request.url).searchParams;
    const productType = params.get("productType") || "mouse-pad";
    if (productType !== "mouse-pad" || (params.has("variant") && params.get("variant") !== "71923")) return reply({ error: "Variant not enabled for shipping tests" }, 400);
    const product = getKeepsakeProduct("mouse-pad");
    const base = `/catalog/blueprints/${product.blueprintId}/print_providers/${product.providerId}/shipping`;
    const list = await read(`${base}.json`);
    if (!Array.isArray(list.data)) throw new Error("Invalid shipping list");
    const available = methods.filter(method => list.data.some((row: { attributes?: { name?: string } }) => row.attributes?.name === method));
    const results = await Promise.all(available.map(async (method): Promise<Rate | null> => {
      const result = await read(`${base}/${method}.json`);
      if (!Array.isArray(result.data)) throw new Error("Invalid shipping rates");
      const rows = result.data.filter((row: { attributes?: { variantId?: number; country?: { code?: string } } }) => row.attributes?.variantId === product.variantId && row.attributes?.country?.code === "US");
      if (!rows.length) return null;
      const uniqueRates = new Set(rows.map((row: { attributes?: { shippingCost?: unknown; country?: unknown; handlingTime?: unknown } }) => JSON.stringify({
        cost: row.attributes?.shippingCost,
        country: row.attributes?.country,
        handlingTime: row.attributes?.handlingTime
      })));
      if (uniqueRates.size !== 1) throw new Error(`${method}: conflicting supplier shipping rates`);
      const a = rows[0].attributes;
      const cost = a.shippingCost?.firstItem;
      if (cost?.currency !== "USD" || !Number.isSafeInteger(cost.amount) || cost.amount < 0) throw new Error("Invalid shipping cost");
      const days = a.handlingTime;
      return { method, supplierCents: cost.amount, deliveryDays: Number.isInteger(days?.from) && Number.isInteger(days?.to) && days.from >= 0 && days.to >= days.from ? { from: days.from, to: days.to } : null };
    }));
    const rates = results.filter((r): r is Rate => r !== null).sort((a,b) => a.supplierCents-b.supplierCents);
    if (!rates.length) return reply({ error: "No verified US catalog rates" }, 503);
    const baseline = rates[0];
    return reply({ testOnly: true, checkoutEnabled: false, productType, variantId: product.variantId, quantity: 1, currency: "usd", country: "US", options: rates.map(r => ({ ...r, included: r.method === baseline.method, proposedUpgradeCents: r.supplierCents - baseline.supplierCents })), note: "Catalog estimates only. Address-specific availability, surcharges, taxes and final checkout amounts require verification." });
  } catch (error) {
    return reply({ error: authorized && error instanceof Error ? error.message : "Unable to verify supplier shipping rates" }, 502);
  }
}
