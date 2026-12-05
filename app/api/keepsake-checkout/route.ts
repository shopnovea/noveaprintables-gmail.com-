
import { NextResponse } from "next/server";
import {
  getKeepsakeMode,
  KEEPSAKE_PRODUCTS,
} from "../../../lib/keepsake-config";
import { POST as mousePadCheckout } from "../mouse-pad-test-checkout/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const mode = getKeepsakeMode();
  if (mode !== "test" && mode !== "live") {
    return NextResponse.json(
      { error: "Universal checkout is not open yet." },
      { status: 503 }
    );
  }

  const body = await request.clone().json().catch(() => null);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Invalid checkout request." },
      { status: 400 }
    );
  }

  const requestedType = body.productType ?? "mouse-pad";
  if (typeof requestedType !== "string" || !Object.prototype.hasOwnProperty.call(KEEPSAKE_PRODUCTS, requestedType)) {
    return NextResponse.json({ error: "This product is not yet available for checkout." }, { status: 409 });
  }
  const config = KEEPSAKE_PRODUCTS[requestedType as keyof typeof KEEPSAKE_PRODUCTS];

  if (
    !config.enabled ||
    String(body.variantId) !== String(config.variantId)
  ) {
    return NextResponse.json(
      { error: "This product is not yet available for checkout." },
      { status: 409 }
    );
  }

  if (
    body.productType !== undefined &&
    body.productType !== requestedType
  ) {
    return NextResponse.json(
      { error: "Product and variant do not match." },
      { status: 400 }
    );
  }

  if (
    body.quantity !== undefined &&
    body.quantity !== config.quantity
  ) {
    return NextResponse.json(
      { error: "This quantity is not yet available." },
      { status: 400 }
    );
  }

  const shippingMethod = body.shippingMethod ?? "economy";

  if (
    shippingMethod !== "economy" &&
    shippingMethod !== "standard"
  ) {
    return NextResponse.json(
      { error: "This shipping option is not available." },
      { status: 400 }
    );
  }

  // Existing checkout handles authentication, artwork
  // verification, supplier rates and secure Stripe pricing.
  // No manufacturing is initiated here.

  return mousePadCheckout(request);
}
