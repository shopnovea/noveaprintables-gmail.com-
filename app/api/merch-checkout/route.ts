import { POST as checkout } from "../merchandise-checkout/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Backwards-compatible checkout alias. All merchandise payments must pass
 * through the same server-side release gate and supplier verification.
 * This endpoint cannot independently enable Stripe or Printify orders.
 */
export async function POST(request: Request) {
  return checkout(request);
}
