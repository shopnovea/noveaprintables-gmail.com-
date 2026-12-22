/** Bulk order discounts (owner, 12/21): 5% off 10+, 10% off 25+.
 * Estimates only: the owner confirms every bulk quote by email, and no
 * quote may go below $5 profit per item. Prices still end in .99. */
export const BULK_MIN = 10;
export const BULK_TIERS = [{ min: 25, pct: 10 }, { min: 10, pct: 5 }];
export function bulkPct(qty: number) { return BULK_TIERS.find(t => qty >= t.min)?.pct ?? 0; }
/** Per-item estimate in cents: discounted, then down to the nearest .99. */
export function bulkEach(priceCents: number, qty: number) {
  const pct = bulkPct(qty);
  if (!pct) return priceCents;
  const raw = priceCents * (100 - pct) / 100;
  return Math.max(99, Math.floor((raw + 1) / 100) * 100 - 1);
}
export const money = (c: number) => "$" + (c / 100).toFixed(2);
