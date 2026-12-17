import { NextResponse } from "next/server";
import Stripe from "stripe";

/**
 * Google Customer Reviews opt-in details for a just-paid order.
 * Only the buyer has the checkout session ID (it is in their success-page
 * address). Returns just what Google's survey opt-in needs; never prices,
 * addresses or anything else.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };
const hide = () => NextResponse.json({ show: false }, { headers: noStore });

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !/^cs_(?:live|test)_[A-Za-z0-9]{8,240}$/.test(sessionId)) return hide();
  try {
    const session = await new Stripe(key).checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid" || !session.livemode) return hide();
    const email = session.customer_details?.email?.trim();
    if (!email) return hide();
    type Ship = { address?: { country?: string | null } | null } | null | undefined;
    const s = session as unknown as {
      shipping_details?: Ship; collected_information?: { shipping_details?: Ship } | null;
    };
    const ship = s.collected_information?.shipping_details ?? s.shipping_details;
    const country = ship?.address?.country ?? session.customer_details?.address?.country ?? "US";
    if (country !== "US") return hide();
    // Made-to-order items: production plus shipping, about two weeks.
    // Digital downloads are delivered right away.
    const days = ship?.address ? 14 : 0;
    const date = new Date((session.created + days * 86400) * 1000).toISOString().slice(0, 10);
    return NextResponse.json(
      { show: true, orderId: session.id, email, country, deliveryDate: date },
      { headers: noStore });
  } catch {
    return hide();
  }
}
