import type Stripe from "stripe";

/**
 * Sales tax collected by Stripe Tax at checkout (owner registered in
 * Massachusetts, 12/17). Tax is added on top of the price, passed to the
 * state, and is never counted as NOVÉA's money.
 */

// Stripe product tax codes. Clothing lets Stripe apply Massachusetts'
// clothing exemption (items up to $175); everything else is a general
// tangible good.
const CLOTHING = /\b(?:t-?shirts?|tees?|shirts?|tank ?tops?|tanks?|hoodies?|sweatshirts?|sweaters?|crew ?necks?|v-?necks?|henleys?|polos?|jerseys?|jackets?|joggers?|sweatpants|pants|shorts|leggings|dresses|skirts|bodysuits?|onesies?|rompers?|socks?|hats?|caps?|beanies?|bucket hats?|raglans?|long ?sleeves?|pajamas?|robes?)\b/i;
const PET = /\b(?:pet|dog|cat)\b/i;
export function stripeTaxCode(title: string): string {
  return CLOTHING.test(title) && !PET.test(title) ? "txcd_30011000" : "txcd_99999999";
}

/** Tax Stripe added to this checkout; 0 when none. Rejects odd values. */
export function checkoutTaxCents(
  session: Pick<Stripe.Checkout.Session, "total_details">,
  pretaxCents: number,
): number {
  const tax = session.total_details?.amount_tax ?? 0;
  // Massachusetts is 6.25%; anything over 10% means something is wrong.
  if (!Number.isSafeInteger(tax) || tax < 0 || tax > Math.ceil(pretaxCents * 0.1)) {
    throw new Error("Unexpected sales tax amount on checkout.");
  }
  return tax;
}

/** Stripe card fee on the whole charge, plus Stripe Tax's 0.5% when tax was collected. */
export function stripeFeesCents(pretaxCents: number, taxCents: number): number {
  const total = pretaxCents + taxCents;
  return Math.ceil(total * 0.029) + 30 + (taxCents > 0 ? Math.ceil(total * 0.005) : 0);
}
