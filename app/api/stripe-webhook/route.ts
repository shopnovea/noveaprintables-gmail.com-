import { POST as handleVerifiedKeepsakePayment } from "../keepsake-webhook/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Compatibility endpoint for NOVÉA's original live Stripe webhook.
 * The shared handler verifies the incoming signature using the
 * matching configured destination secret, retrieves the paid Stripe
 * session and records the order idempotently.
 *
 * Do not simply acknowledge payment without storing the order.
 */
export async function POST(request: Request) {
  return handleVerifiedKeepsakePayment(request);
}
