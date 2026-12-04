import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getFulfillmentMode,
} from "../../../../lib/keepsake-config";
import {
  createPersonalizedProduct,
} from "../../../../lib/printify-products";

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

    const owner = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (!url || !anonKey || !serviceKey || !owner) {
      return reply({
        error: "Product creation is not configured.",
      }, 503);
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply({
        error: "Please sign in.",
      }, 401);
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
      return reply({
        error: "Access denied.",
      }, 403);
    }

    if (getFulfillmentMode() !== "manual") {
      return reply({
        error: "Manual fulfillment is not enabled.",
      }, 403);
    }

    const body = await request.json();
    const orderId = body.orderId;

    if (
      typeof orderId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
    ) {
      return reply({
        error: "Invalid order ID.",
      }, 400);
    }

    if (body.confirmed !== true) {
      return reply({
        error: "Product creation must be confirmed.",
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
      return reply({
        error: "Order not found.",
      }, 404);
    }

    if (
      order.is_test !== false ||
      order.status !== "paid" ||
      !order.stripe_session_id ||
      !order.stripe_payment_intent_id ||
      !(order.amount_paid_cents > 0)
    ) {
      return reply({
        error: "A paid live order is required.",
      }, 400);
    }

    if (order.printify_order_id) {
      return reply({
        success: true,
        alreadyCreated: true,
        printifyOrderId: order.printify_order_id,
        fulfillmentStatus: order.fulfillment_status,
        productionRequested: false,
      });
    }

    if (
      !order.fulfillment_approved_at ||
      !order.design_approved_at ||
      !order.approved_artwork_hash ||
      !order.artwork_path?.startsWith("live/") ||
      order.artwork_transfer_status !== "uploaded" ||
      !order.printify_artwork_id ||
      order.fulfillment_status !== "not_submitted" ||
      order.printify_external_id
    ) {
      return reply({
        error: "Order is not eligible for product creation.",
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
        error: "Complete US shipping information is required.",
      }, 400);
    }

    if (
      order.printify_product_id &&
      order.product_creation_status === "created"
    ) {
      return reply({
        success: true,
        alreadyCreated: true,
        printifyProductId: order.printify_product_id,
        productCreationStatus: "created",
        shippingQuotePending: true,
        productionRequested: false,
      });
    }

    if (
      order.product_creation_status !== "not_created" ||
      order.printify_product_id
    ) {
      return reply({
        error: "Product creation requires manual review.",
        automaticRetry: false,
      }, 409);
    }

    const { data: claimed, error: claimError } =
      await admin.rpc("claim_product_creation", {
        p_order_id: orderId,
      });

    if (claimError || claimed !== true) {
      return reply({
        error: "Product creation could not be reserved.",
      }, 409);
    }

    let printifyProductId: string | null = null;

    try {
      const { data: reserved, error: reservedError } =
        await admin
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq("product_creation_status", "creating")
          .eq("is_test", false)
          .eq("status", "paid")
          .single();

      if (
        reservedError ||
        !reserved ||
        !reserved.fulfillment_approved_at ||
        !reserved.design_approved_at ||
        !reserved.printify_artwork_id ||
        reserved.artwork_transfer_status !== "uploaded" ||
        reserved.fulfillment_status !== "not_submitted" ||
        reserved.printify_product_id ||
        reserved.printify_order_id
      ) {
        throw new Error("Reserved order unavailable.");
      }

      const result = await createPersonalizedProduct({
        orderId: reserved.id,
        productType: reserved.product_type,
        artworkId: reserved.printify_artwork_id,
      });

      printifyProductId = result.id;

      const { data: updated, error: updateError } =
        await admin
          .from("orders")
          .update({
            printify_product_id: printifyProductId,
            product_creation_status: "created",
            product_creation_error: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId)
          .eq("product_creation_status", "creating")
          .select("id")
          .maybeSingle();

      if (updateError || !updated) {
        throw new Error(
          "Unable to record personalized product."
        );
      }

      return reply({
        success: true,
        orderId,
        printifyProductId,
        productCreationStatus: "created",
        shippingQuotePending: true,
        productionRequested: false,
      });

    } catch {
      const { error: reviewError } =
        await admin
          .from("orders")
          .update({
            ...(printifyProductId
              ? { printify_product_id: printifyProductId }
              : {}),
            product_creation_status: "review_required",
            product_creation_error:
              "Product creation could not be confirmed. Review Printify before retrying.",
            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId)
          .eq("product_creation_status", "creating");

      if (reviewError) {
        console.error(
          "Product requires manual reconciliation:",
          orderId
        );
      }

      return reply({
        error: "Product creation requires manual review.",
        automaticRetry: false,
      }, 502);
    }

  } catch {
    return reply({
      error: "Unable to create personalized product.",
    }, 500);
  }
}
