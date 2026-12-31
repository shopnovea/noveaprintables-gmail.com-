import "server-only";
import { getPrintifyConfig } from "./printify";
import { expansionPrintShops } from "./novea-expansion-sale";
import { KEEPSAKE_PRODUCTS } from "./keepsake-config";

/** Owner 12/31: products whose Printify print shop is in the U.S. ("Printed in the USA" badge).
 *  Only products checked here get the badge, so the claim stays true. */
let cache: { until: number; ids: number[] } | null = null;
const countries = new Map<number, string>();
export async function usPrintedBlueprints(): Promise<number[]> {
  if (cache && Date.now() < cache.until) return cache.ids;
  const rows = [...await expansionPrintShops(),
    ...Object.values(KEEPSAKE_PRODUCTS).map(k => ({ blueprintId: k.blueprintId, providerId: k.providerId }))];
  const { token } = getPrintifyConfig();
  const todo = [...new Set(rows.map(r => r.providerId))].filter(id => !countries.has(id));
  const started = Date.now();
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < todo.length && Date.now() - started < 40000) {
      const id = todo[i++];
      try {
        const r = await fetch("https://api.printify.com/v1/catalog/print_providers/" + id + ".json",
          { headers: { Authorization: "Bearer " + token, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
        if (r.ok) countries.set(id, String(((await r.json()) as { location?: { country?: string } }).location?.country ?? "").toUpperCase());
      } catch { /* no badge for that one */ }
    }
  }));
  const us = (c?: string) => c === "US" || c === "USA" || c === "UNITED STATES";
  const ids = [...new Set(rows.filter(r => us(countries.get(r.providerId))).map(r => r.blueprintId))];
  cache = { until: Date.now() + (todo.every(id => countries.has(id)) ? 6 * 3600_000 : 5 * 60_000), ids };
  return ids;
}
