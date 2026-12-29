/** Merchandise product type: "merch-<variantId>" (the product's usual print
 * spot) or "merch-<variantId>-<spot>" when the customer picked another spot
 * (owner, 12/21: let customers choose front or back). Only the released
 * expansion catalog accepts a spot; every fixed product keeps its own. */
export const MERCH_TYPE = /^merch-([1-9][0-9]{1,8})(?:-([a-z_]{2,24}))?$/;
export function parseMerchType(s: unknown): { variantId: number; spot: string | null } | null {
  const m = typeof s === "string" ? MERCH_TYPE.exec(s) : null;
  return m ? { variantId: Number(m[1]), spot: m[2] ?? null } : null;
}
export function merchType(variantId: number | string, spot?: string | null) {
  return "merch-" + variantId + (spot ? "-" + spot : "");
}
/** Spots a customer may choose, by product (owner rules 12/18–12/21):
 * tees, sweatshirts, hoodies: front or back. Sweaters: front or left chest,
 * never the back. Everything else: no choice. Sleeves are never offered. */
export function customerSpotRule(title: string): RegExp | null {
  if (/\b(?:sweaters?|cardigans?|knit)\b/i.test(title)) return /^(?:front|left_?chest|chest_?left|front_left_chest)$/;
  if (/\b(?:t-?shirts?|tees?|shirts?|sweatshirts?|hoodies?|crew ?necks?|crewnecks?|long sleeve|raglans?|tank(?: top)?s?|pullovers?)\b/i.test(title)) return /^(?:front|back)$/;
  return null;
}
export function spotName(position: string) {
  const p = position.toLowerCase();
  if (p === "front") return "Front";
  if (p === "back") return "Back";
  if (/left_?chest|chest_?left/.test(p)) return "Left chest";
  return p.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());
}

/** Owner 12/29: paper cards and invitations print on BOTH sides at no extra
 * Printify cost. Only these offer "Front & back", and only when Printify lists
 * a front and a back of the same size for the exact option. */
export const DUPLEX_SPOT = "duplex";
export function duplexRule(title: string): boolean {
  if (/\b(?:playing|trading|tarot|gift cards?|card holders?|card cases?|phone|wallet)\b/i.test(title)) return false;
  return /\b(?:post ?cards?|greeting cards?|invitations?|note ?cards?|flat cards?|folded cards?|thank you cards?|cards?)\b/i.test(title);
}
