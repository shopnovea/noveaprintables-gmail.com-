import type Stripe from "stripe";
import { checkoutTaxCents } from "./stripe-tax";
import { cartLinesFromMetadata, cartTotals, splitCartId, unitTaxShare } from "./cart-lines";

type CartOrder = { stripe_session_id: string; stripe_payment_intent_id: string; product_type: string;
  approved_artwork_hash: string; amount_paid_cents: number; quantity?: number };

/** For one cart unit's order (ids ending in #line.unit): checks the paid cart
 * session holds exactly this item at exactly this amount, and that the whole
 * payment equals the cart total plus tax. Returns this unit's share of the
 * sales tax for profit checks. Throws on anything unexpected (owner 12/25). */
export function verifyCartUnit(order: CartOrder, session: Stripe.Checkout.Session, payment: Stripe.PaymentIntent): number {
  const s = splitCartId(order.stripe_session_id), p = splitCartId(order.stripe_payment_intent_id);
  if (s.line === null || p.line !== s.line || p.unit !== s.unit) throw new Error("Cart order ids do not match.");
  const lines = cartLinesFromMetadata(session.metadata);
  const line = lines?.[s.line];
  if (!lines || !line || s.unit === null || s.unit >= line.q) throw new Error("Cart item missing from the payment.");
  const { discount, pretax } = cartTotals(lines);
  const tax = checkoutTaxCents(session, pretax);
  if (line.t !== order.product_type || line.h !== order.approved_artwork_hash ||
      line.c - line.d !== order.amount_paid_cents || (order.quantity !== undefined && order.quantity !== 1) ||
      session.metadata?.pretax_cents !== String(pretax) || session.metadata?.discount_cents !== String(discount) ||
      (session.total_details?.amount_discount ?? 0) !== discount ||
      session.amount_total !== pretax + tax || payment.amount_received !== pretax + tax ||
      (session.shipping_cost?.amount_total ?? 0) !== 0 ||
      !Object.entries(session.metadata ?? {}).every(([k, v]) => payment.metadata?.[k] === v))
    throw new Error("Cart payment does not match this order.");
  return unitTaxShare(tax, order.amount_paid_cents, pretax);
}

export const isCartOrder = (order: { stripe_session_id?: string | null }) => splitCartId(order.stripe_session_id ?? "").line !== null;
export const stripeBaseId = (id: string) => splitCartId(id).base;
