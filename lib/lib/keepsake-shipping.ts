import "server-only";
import { getPrintifyConfig } from "./printify";
import { getKeepsakeProduct } from "./keepsake-config";
const methods = ["economy", "standard", "priority", "express"] as const;
type Method = typeof methods[number];
type Rate = { method: Method; supplierCents: number; deliveryDays: { from: number; to: number } | null };
async function read(path: string) {
  const { token } = getPrintifyConfig();
  const response = await fetch(`https://api.printify.com/v2${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Printify HTTP ${response.status} at ${path}`);
  return await response.json();
}
export async function getMousePadShippingQuote() {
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
    if (!rates.length) throw new Error("No verified US catalog rates");
    const baseline = rates[0];
    return { variantId: product.variantId, quantity: 1, currency: "usd", country: "US", options: rates.map(r => ({ ...r, included: r.method === baseline.method, proposedUpgradeCents: r.supplierCents - baseline.supplierCents })) };
}
