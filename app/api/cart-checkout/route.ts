import { noFirstOrderDiscount } from "../../../lib/business-info";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { stripeTaxCode } from "../../../lib/stripe-tax";
import { getKeepsakeMode, getKeepsakeStripeKey, fulfillmentEnabled } from "../../../lib/keepsake-config";
import { customerProductName } from "../../../lib/customer-product-name";
import { checkMerchLine } from "../../../lib/merch-line-check";
import { CART_MAX_LINES, CART_MAX_QTY, type CartLine, welcomeCutForUnit, familyCutForUnit, cartTotals } from "../../../lib/cart-lines";

/** Cart checkout (owner 12/25): several personalized items in one payment.
 * Every item runs the exact same checks as single-item checkout. Basic U.S.
 * shipping stays built into each price. First order: 10% off the whole cart,
 * item by item, never below cost on any item. Rugs (shipping paid at checkout)
 * are bought on their own. Nothing is charged until the shopper pays on Stripe. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const headers = { "Cache-Control": "private, no-store" };
const json = (value: object, status = 200) => NextResponse.json(value, { status, headers });
const WELCOME_DISCOUNT_LIVE = true;

type Item = { productType?: unknown; variantId?: unknown; artworkId?: unknown; artworkHash?: unknown;
  shippingMethod?: unknown; quantity?: unknown };

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null) as { items?: unknown; testCheckout?: unknown; familyCode?: unknown } | null;
    const testMode = body?.testCheckout === true;
    if (!testMode && (process.env.MERCH_CHECKOUT_ENABLED !== "true" ||
        getKeepsakeMode() !== "live" || !fulfillmentEnabled()))
      return json({ error: "Checkout is not available yet." }, 503);
    const stripeKey = testMode ? process.env.STRIPE_TEST_SECRET_KEY?.trim() : getKeepsakeStripeKey();
    const webhookSecret = testMode ? process.env.KEEPSAKE_TEST_WEBHOOK_SECRET : process.env.KEEPSAKE_WEBHOOK_SECRET;
    if (!stripeKey || !(testMode ? stripeKey.startsWith("sk_test_") :
          (stripeKey.startsWith("sk_live_") || stripeKey.startsWith("rk_live_"))) ||
        !webhookSecret?.startsWith("whsec_"))
      return json({ error: testMode ? "Stripe test checkout is not configured." : "Live payment configuration is incomplete." }, 503);
    if (!testMode && (!process.env.KEEPSAKE_OWNER_EMAIL?.trim() || !process.env.PRINTIFY_API_TOKEN?.trim() ||
        !/^\d+$/.test(process.env.printify_shop_id?.trim() ?? "")))
      return json({ error: "Merchandise fulfillment is not configured." }, 503);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anon || !service) return json({ error: "Customer storage is not configured." }, 503);
    const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer) return json({ error: "Please sign in before checkout." }, 401);
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !user?.email_confirmed_at || !user.email)
      return json({ error: "Please sign in with a confirmed email." }, 401);
    if (testMode && (!process.env.KEEPSAKE_OWNER_EMAIL ||
        user.email.trim().toLowerCase() !== process.env.KEEPSAKE_OWNER_EMAIL.trim().toLowerCase()))
      return json({ error: "Only the verified owner can run simulated payments." }, 403);

    // Owner 12/31: family code (set in Vercel as FAMILY_PRICE_CODE) = family price, at cost.
    const typed = typeof body?.familyCode === "string" ? body.familyCode.trim().toUpperCase() : "";
    const secret = (process.env.FAMILY_PRICE_CODE ?? "").trim().toUpperCase();
    let family = false;
    if (typed) {
      const a = createHash("sha256").update(typed).digest(), b = createHash("sha256").update(secret).digest();
      family = secret.length >= 6 && timingSafeEqual(a, b);
      if (!family) return json({ error: "That code isn't right. Check it, or remove it to check out." }, 400);
    }

    const items = Array.isArray(body?.items) ? body!.items as Item[] : [];
    if (items.length < 1) return json({ error: "Your cart is empty." }, 400);
    if (items.length > CART_MAX_LINES) return json({ error: `Up to ${CART_MAX_LINES} different items per order.` }, 400);
    const seen = new Set<string>();
    for (const it of items) {
      if (!Number.isSafeInteger(it?.quantity) || (it.quantity as number) < 1 || (it.quantity as number) > CART_MAX_QTY)
        return json({ error: `Choose 1 to ${CART_MAX_QTY} of each item. For 10 or more, ask for a bulk quote.` }, 400);
      const key = String(it.productType) + "|" + String(it.artworkHash);
      if (seen.has(key)) return json({ error: "The same item is in your cart twice. Change the number instead." }, 400);
      seen.add(key);
    }

    // Same checks as single checkout, one item at a time.
    const lines: CartLine[] = [];
    const names: string[] = [];
    const titles: string[] = [];
    let sellerId = "";
    for (const it of items) {
      const checked = await checkMerchLine({
        productType: it.productType, variantId: it.variantId, quantity: 1, designApproved: true,
        approvalVersion: "1", artworkId: it.artworkId, artworkHash: it.artworkHash, shippingMethod: it.shippingMethod,
      }, user, testMode, url, service, { skipRepeatCheck: true });
      if (checked instanceof Response) {
        const problem = await checked.clone().json().catch(() => ({})) as { error?: string; code?: string };
        return json({ error: (problem.error ?? "One item can't be ordered right now.") + " (Cart item: " +
          String(it.productType) + ")", code: problem.code, productType: it.productType }, checked.status);
      }
      const { sku, variantId, productType, displayPrice, subtotal, includedShipping, roundingCents, mouse, registered } = checked;
      if (sku.paidShippingCents !== undefined)
        return json({ error: "Rugs are bought on their own, because their shipping is added at checkout.", productType }, 409);
      if (sellerId && sellerId !== mouse.seller_id) return json({ error: "Store configuration changed. Please try again." }, 503);
      sellerId = mouse.seller_id;
      lines.push({ t: productType, v: variantId, p: registered![0].id, a: String(it.artworkId), h: String(it.artworkHash),
        q: it.quantity as number, c: displayPrice, s: subtotal, i: includedShipping, r: roundingCents,
        m: sku.productionCostCents, d: 0, b: sku.blueprintId, o: sku.providerId, w: sku.shippingMethod });
      titles.push(sku.title);
      names.push("NOVÉA Personalized " + customerProductName(sku.title) + " — " + sku.option);
    }

    // First order: 10% off the whole cart, item by item (owner 12/25).
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    let first = testMode;
    if (!testMode && WELCOME_DISCOUNT_LIVE) {
      const { data: past, error: pastError } = await admin.from("orders").select("id")
        .eq("buyer_id", user.id).eq("is_test", false).limit(1);
      first = !pastError && (past ?? []).length === 0;
    }
    if (family) for (const l of lines) l.d = familyCutForUnit(l);
    else if (first) lines.forEach((l, k) => { l.d = noFirstOrderDiscount(titles[k]) ? 0 : welcomeCutForUnit(l); });
    const { gross, discount, pretax } = cartTotals(lines);
    for (const l of lines) {
      // Every unit must still meet the $5 rule unless it carries the first-order or family cut.
      if (l.d === 0 && l.s + l.r - l.m - (Math.ceil(l.c * 0.029) + 30) < 500)
        return json({ error: "Supplier pricing requires review for one item.", productType: l.t }, 409);
    }

    const stripe = new Stripe(stripeKey);
    let coupon: string | undefined;
    if (discount > 0) {
      const id = (family ? "NOVEA_CODE_" : "NOVEA_CART10_") + discount;
      try { await stripe.coupons.retrieve(id); coupon = id; }
      catch {
        try { await stripe.coupons.create({ id, amount_off: discount, currency: "usd", duration: "once",
          name: family ? "Special price" : "Welcome! 10% off your first order" }); coupon = id; }
        catch { try { await stripe.coupons.retrieve(id); coupon = id; } catch { coupon = undefined; } }
      }
      if (!coupon) for (const l of lines) l.d = 0;
    }
    const totals = coupon ? { gross, discount, pretax } : { gross, discount: 0, pretax: gross };

    const approvedAt = new Date().toISOString();
    const metadata: Record<string, string> = {
      cart: "1", buyer_id: user.id, seller_id: sellerId, line_count: String(lines.length),
      test_order: String(testMode), order_mode: testMode ? "test" : "live", fulfillment: "disabled",
      design_approved: "true", design_approved_at: approvedAt, approval_version: "1",
      shipping_policy: "included-basic-99-v1", currency: "usd",
      price_plan: family && coupon ? "code" : "standard",
      gross_cents: String(totals.gross), discount_cents: String(totals.discount), pretax_cents: String(totals.pretax),
    };
    lines.forEach((l, k) => { metadata["l" + k] = JSON.stringify(l); });
    if (Object.values(metadata).some(v => v.length > 500)) return json({ error: "Cart is too large. Please remove an item." }, 400);

    const fingerprint = createHash("sha256").update(JSON.stringify(lines)).digest("hex").slice(0, 32);
    const session = await stripe.checkout.sessions.create({
      mode: "payment", payment_method_types: ["card"],
      customer_email: user.email, client_reference_id: user.id,
      automatic_tax: { enabled: true },
      line_items: lines.map((l, k) => ({ price_data: { currency: "usd", tax_behavior: "exclusive" as const, product_data: {
        name: names[k], description: "Personalized merchandise. Basic U.S. shipping included.",
        tax_code: stripeTaxCode(titles[k]) }, unit_amount: l.c }, quantity: l.q })),
      phone_number_collection: { enabled: true },
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: [{ shipping_rate_data: { type: "fixed_amount", display_name: "US Standard Shipping (included)",
        fixed_amount: { amount: 0, currency: "usd" }, tax_behavior: "exclusive", metadata: { novea_cart: "1" } } }],
      ...(coupon ? { discounts: [{ coupon }] } : {}),
      metadata, payment_intent_data: { metadata },
      success_url: testMode ? "https://noveaodelis.com/admin?merch_test_session={CHECKOUT_SESSION_ID}"
        : "https://noveaodelis.com/my-orders?checkout=success&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://noveaodelis.com/cart?checkout=cancelled",
    }, { idempotencyKey: (testMode ? "cart-test-" : "cart-live-") + user.id + "-" + fingerprint + "-" + (coupon ?? "full") });
    if (!session.url) return json({ error: "Unable to start payment." }, 503);
    return json({ success: true, url: session.url, testMode });
  } catch (error) {
    console.error("Cart checkout error", error);
    return json({ error: "Unable to start checkout." }, 503);
  }
}
