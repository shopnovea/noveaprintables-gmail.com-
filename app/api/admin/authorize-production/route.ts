
import { checkoutTaxCents } from "../../../../lib/stripe-tax";
import { verifyCartUnit, isCartOrder, stripeBaseId } from "../../../../lib/cart-payment-check";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { createHash } from "node:crypto";

import {
  getFulfillmentMode,
} from "../../../../lib/keepsake-config";

import {
  authorizePrintifyProduction,
} from "../../../../lib/printify-orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();

    const owner = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (
      !url ||
      !anonKey ||
      !serviceKey ||
      !owner ||
      !(stripeKey?.startsWith("sk_live_") || stripeKey?.startsWith("rk_live_"))
    ) {
      return reply({
        error: "Production authorization is not configured."
      }, 503);
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply({ error: "Please sign in." }, 401);
    }

    const auth = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await auth.auth.getUser(
      authorization.slice(7).trim()
    );

    if (
      authError ||
      !user?.email_confirmed_at ||
      user.email?.trim().toLowerCase() !== owner
    ) {
      return reply({ error: "Access denied." }, 403);
    }

    if (getFulfillmentMode() === "disabled") {
      return reply({
        error: "Manual fulfillment is not enabled."
      }, 403);
    }

    const body = await request.json();
    const orderId = body.orderId;

    if (
      typeof orderId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
    ) {
      return reply({ error: "Invalid order ID." }, 400);
    }

    // Live checkout verification order: never send to production.
    if (orderId.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a") {
      return reply({ error: "This live test order is permanently excluded from fulfillment." }, 409);
    }

    if (body.confirmed !== true) {
      return reply({
        error: "Manufacturing authorization must be confirmed."
      }, 400);
    }

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: order, error: orderError } =
      await admin
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .maybeSingle();

    if (orderError || !order) {
      return reply({ error: "Order not found." }, 404);
    }

    if (order.is_test !== false) {
      return reply({
        error: "Test orders cannot enter production."
      }, 400);
    }

    if (order.production_authorized_at) {
      return reply({
        success: true,
        alreadyAuthorized: true,
        authorizedAt: order.production_authorized_at,
      });
    }

    if (
      order.status !== "paid" ||
      order.fulfillment_status !== "created" ||
      !order.stripe_session_id ||
      !order.stripe_payment_intent_id ||
      !order.fulfillment_approved_at ||
      !order.design_approved_at ||
      !order.approved_artwork_hash ||
      !order.artwork_path?.startsWith("live/") ||
      order.artwork_transfer_status !== "uploaded" ||
      !order.printify_artwork_id ||
      !order.printify_order_id ||
      order.printify_external_id !== order.id ||
      order.fulfillment_submitted_at ||
      !Number.isInteger(order.amount_paid_cents) ||
      order.amount_paid_cents <= 0
    ) {
      return reply({
        error: "Order is not eligible for production."
      }, 409);
    }

    const { data: shipping, error: shippingError } =
      await admin
        .from("order_shipping")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle();

    if (
      shippingError ||
      !shipping ||
      shipping.country !== "US" ||
      !shipping.recipient_name?.trim() ||
      !shipping.email?.trim() ||
      !shipping.address_line1?.trim() ||
      !shipping.city?.trim() ||
      !shipping.state?.trim() ||
      !shipping.postal_code?.trim()
    ) {
      return reply({
        error: "Complete shipping information is required."
      }, 400);
    }

    const { data: artwork, error: artworkError } =
      await admin.storage
        .from("customer-artwork")
        .download(order.artwork_path);

    if (artworkError || !artwork) {
      return reply({
        error: "Approved artwork is unavailable."
      }, 409);
    }

    const bytes = Buffer.from(
      await artwork.arrayBuffer()
    );

    const hash = createHash("sha256")
      .update(bytes)
      .digest("hex");

    if (
      hash !== order.approved_artwork_hash ||
      bytes.length < 33 ||
      !bytes.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ) ||
      bytes.toString("ascii", 12, 16) !== "IHDR" ||
      bytes.readUInt32BE(16) !== order.print_width ||
      bytes.readUInt32BE(20) !== order.print_height
    ) {
      return reply({
        error: "Approved artwork verification failed."
      }, 409);
    }

    const stripe = new Stripe(stripeKey);

    async function verifyPayment() {
      // Cart orders (owner 12/25) keep "#line.unit" after the Stripe ids.
      const cart = isCartOrder(order);
      const session =
        await stripe.checkout.sessions.retrieve(
          stripeBaseId(order.stripe_session_id)
        );

      const payment =
        await stripe.paymentIntents.retrieve(
          stripeBaseId(order.stripe_payment_intent_id),
          {
            expand: ["latest_charge"],
          }
        );

      const charge = payment.latest_charge;

      const sessionPaymentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id;

      if (
        !session.livemode ||
        session.status !== "complete" ||
        session.payment_status !== "paid" ||
        sessionPaymentId !== payment.id ||
        session.client_reference_id !== order.buyer_id ||
        (cart ? (session.metadata?.cart !== "1" || session.metadata?.buyer_id !== order.buyer_id ||
                 order.approved_artwork_hash !== hash)
              : session.metadata?.approved_artwork_hash !== hash) ||
        session.metadata?.design_approved !== "true" ||
        session.metadata?.test_order !== "false" ||
        (!cart && session.amount_total !== order.amount_paid_cents + checkoutTaxCents(session, order.amount_paid_cents)) ||
        session.currency !== order.currency ||
        !payment.livemode ||
        payment.status !== "succeeded" ||
        (!cart && payment.amount_received !== order.amount_paid_cents + checkoutTaxCents(session, order.amount_paid_cents)) ||
        payment.currency !== order.currency ||
        (!cart && payment.metadata?.approved_artwork_hash !== hash) ||
        !charge ||
        typeof charge === "string" ||
        !charge.paid ||
        !charge.captured ||
        charge.refunded ||
        charge.amount_refunded > 0 ||
        charge.disputed
      ) {
        throw new Error(
          "Live payment verification failed."
        );
      }

      if (cart) verifyCartUnit(order, session, payment);

      const refunds = await stripe.refunds.list({
        payment_intent: payment.id,
        limit: 100,
      });

      if (
        refunds.has_more ||
        refunds.data.some(
          (refund) =>
            refund.status !== "failed" &&
            refund.status !== "canceled"
        )
      ) {
        throw new Error(
          "Payment has a refund requiring review."
        );
      }

      const disputes = await stripe.disputes.list({
        charge: charge.id,
        limit: 1,
      });

      if (disputes.data.length > 0) {
        throw new Error(
          "Payment has a dispute requiring review."
        );
      }
    }

    try {
      await verifyPayment();
    } catch {
      return reply({
        error: "Payment could not be verified. Review Stripe before proceeding."
      }, 409);
    }

    const { data: claimed, error: claimError } =
      await admin.rpc(
        "claim_production_authorization",
        {
          p_order_id: orderId,
        }
      );

    if (claimError || claimed !== true) {
      return reply({
        error: "Order could not be reserved for production."
      }, 409);
    }

    try {
      const { data: reserved, error: reservedError } =
        await admin
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq("fulfillment_status", "authorizing")
          .single();

      if (
        reservedError ||
        !reserved ||
        reserved.approved_artwork_hash !== hash ||
        reserved.stripe_payment_intent_id !==
          order.stripe_payment_intent_id ||
        reserved.printify_order_id !==
          order.printify_order_id ||
        reserved.amount_paid_cents !==
          order.amount_paid_cents
      ) {
        throw new Error(
          "Reserved order could not be verified."
        );
      }

      await verifyPayment();

      await authorizePrintifyProduction(reserved);

      const now = new Date().toISOString();

      const { data: updated, error: updateError } =
        await admin
          .from("orders")
          .update({
            fulfillment_status: "submitted",
            production_authorized_at: now,
            fulfillment_submitted_at: now,
            fulfillment_error: null,
            updated_at: now,
          })
          .eq("id", orderId)
          .eq("fulfillment_status", "authorizing")
          .select("id")
          .maybeSingle();

      if (updateError || !updated) {
        throw new Error(
          "Production submission could not be recorded."
        );
      }

      return reply({
        success: true,
        orderId,
        printifyOrderId: reserved.printify_order_id,
        fulfillmentStatus: "submitted",
        productionRequested: true,
        authorizedAt: now,
      });

    } catch {
      const { error: reviewError } =
        await admin
          .from("orders")
          .update({
            fulfillment_status: "review_required",
            fulfillment_error:
              "Production authorization could not be confirmed. Review Stripe and Printify before retrying.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId)
          .eq("fulfillment_status", "authorizing");

      if (reviewError) {
        console.error(
          "Production requires manual reconciliation:",
          orderId
        );
      }

      return reply({
        error: "Production authorization requires manual review.",
        automaticRetry: false,
      }, 502);
    }

  } catch {
    return reply({
      error: "Unable to authorize production."
    }, 500);
  }
}
