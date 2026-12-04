import { NextResponse } from "next/server";
import { getKeepsakeMode, KEEPSAKE_PRODUCTS } from "../../../lib/keepsake-config";
import { POST as mousePadCheckout } from "../mouse-pad-test-checkout/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Initial universal gateway: only the existing verified configuration is
// eligible, and only in owner-only test mode. No client-supplied prices.
export async function POST(request: Request) {
  if (getKeepsakeMode() !== "test") {
    return NextResponse.json({ error: "Universal checkout is not open yet." }, { status: 503 });
  }
  const body = await request.clone().json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }
  const config = KEEPSAKE_PRODUCTS["mouse-pad"];
  if (!config.enabled || String(body.variantId) !== String(config.variantId)) {
    return NextResponse.json({ error: "This product is not yet available for checkout." }, { status: 409 });
  }
  if (body.productType !== undefined && body.productType !== "mouse-pad") {
    return NextResponse.json({ error: "Product and variant do not match." }, { status: 400 });
  }
  if ((body.quantity !== undefined && body.quantity !== config.quantity) ||
      (body.shippingMethod !== undefined && body.shippingMethod !== "economy")) {
    return NextResponse.json({ error: "This quantity or shipping option is not yet available." }, { status: 400 });
  }
  // Reuse existing authentication, artwork integrity checks, server pricing,
  // Stripe test session and order metadata. Never initiate fulfillment here.
  return mousePadCheckout(request);
}
