import { MERCH_TYPE } from "./merch-product-type";
import { stripeFeesCents } from "./stripe-tax";

/** Shared rules for cart checkouts (owner 12/25). One payment can hold several
 * items; each item is checked exactly like a single-item checkout, then
 * recorded as one order per unit so Printify sending, tracking and My Orders
 * keep working one item at a time. */

export const CART_MAX_LINES = 10;
export const CART_MAX_QTY = 9;

/** One cart line as stored in the Stripe session metadata (key l0, l1, …). */
export type CartLine = {
  t: string;   // product type, e.g. merch-12345 or merch-12345-back
  v: number;   // Printify variant
  p: string;   // NOVÉA product record id
  a: string;   // saved artwork id
  h: string;   // approved artwork hash
  q: number;   // quantity
  c: number;   // price shown per unit (cents, shipping included)
  s: number;   // approved item price per unit (cents)
  i: number;   // included basic U.S. shipping per unit (cents)
  r: number;   // .99 rounding per unit (cents)
  m: number;   // supplier production cost per unit (cents)
  d: number;   // first-order discount per unit (cents, 0 if none)
  b: number;   // blueprint
  o: number;   // provider
  w: "economy" | "standard"; // basic shipping method
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const int = (x: unknown, min: number, max: number) => Number.isSafeInteger(x) && (x as number) >= min && (x as number) <= max;

export function parseCartLine(raw: string | undefined): CartLine | null {
  if (!raw) return null;
  let x: CartLine;
  try { x = JSON.parse(raw); } catch { return null; }
  if (!x || typeof x !== "object" || typeof x.t !== "string" || !MERCH_TYPE.test(x.t) ||
      !int(x.v, 1, 1e9) || !UUID.test(x.p ?? "") || !UUID.test(x.a ?? "") || !/^[0-9a-f]{64}$/.test(x.h ?? "") ||
      !int(x.q, 1, CART_MAX_QTY) || !int(x.c, 100, 500000) || !int(x.s, 1, 500000) || !int(x.i, 0, 10000) ||
      !int(x.r, 0, 99) || !int(x.m, 1, 500000) || !int(x.d, 0, 500000) || !int(x.b, 1, 1e9) || !int(x.o, 1, 1e9) ||
      (x.w !== "economy" && x.w !== "standard"))
    return null;
  return x;
}

/** All lines of a cart session, in order; null if anything is off. */
export function cartLinesFromMetadata(meta: Record<string, string> | null | undefined): CartLine[] | null {
  if (!meta || meta.cart !== "1") return null;
  const n = Number(meta.line_count);
  if (!int(n, 1, CART_MAX_LINES)) return null;
  const lines: CartLine[] = [];
  for (let k = 0; k < n; k++) {
    const line = parseCartLine(meta["l" + k]);
    if (!line) return null;
    lines.push(line);
  }
  return lines;
}

export const cardFee = (cents: number) => Math.ceil(cents * 0.029) + 30;

/** The first-order cut for one unit: 10% of its shown price, taken from the
 * included shipping allowance, and never a loss on that unit. 0 if not allowed. */
export function welcomeCutForUnit(line: Pick<CartLine, "c" | "s" | "i" | "r" | "m">): number {
  const cut = Math.round(line.c * 0.10);
  if (cut <= 0 || cut > line.i + line.r) return 0;
  return line.s + line.r - cut - line.m - cardFee(line.c - cut) >= 0 ? cut : 0;
}

/** Owner 12/31: family price for one unit: what the item costs NOVÉA (supplier
 * cost + basic shipping), plus card and tax fees figured on a high 10% sales tax,
 * plus a 50¢ cushion for small supplier price changes. Never a loss. 0 if the
 * unit can't go lower than its shown price. */
export const FAMILY_CUSHION_CENTS = 50;
export function familyCutForUnit(line: Pick<CartLine, "c" | "i" | "m">): number {
  const cost = line.m + line.i;
  let pay = cost;
  while (pay < line.c && pay - cost - stripeFeesCents(pay, Math.ceil(pay * 0.10)) - FAMILY_CUSHION_CENTS < 0) pay++;
  return pay < line.c ? line.c - pay : 0;
}

/** The pre-tax amount each unit pays and the cart total. */
export function cartTotals(lines: CartLine[]) {
  const gross = lines.reduce((t, l) => t + l.c * l.q, 0);
  const discount = lines.reduce((t, l) => t + l.d * l.q, 0);
  return { gross, discount, pretax: gross - discount };
}

/** Order ids for cart units carry a suffix so each unit is its own order:
 * cs_…#line.unit and pi_…#line.unit. Stripe calls use the part before #. */
export const cartUnitSuffix = (line: number, unit: number) => "#" + line + "." + unit;
export function splitCartId(id: string): { base: string; line: number | null; unit: number | null } {
  const m = /^([^#]+)#(\d+)\.(\d+)$/.exec(id ?? "");
  return m ? { base: m[1], line: Number(m[2]), unit: Number(m[3]) } : { base: id, line: null, unit: null };
}

/** This unit's share of the sales tax, for profit checks (never charged again). */
export function unitTaxShare(totalTax: number, unitPretax: number, cartPretax: number): number {
  if (totalTax <= 0 || cartPretax <= 0) return 0;
  return Math.round(totalTax * unitPretax / cartPretax);
}
