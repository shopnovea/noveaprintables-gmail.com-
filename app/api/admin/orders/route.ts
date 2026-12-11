import {resolveKeepsakeProduct} from "../../../../lib/baby-kids-product";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import {
  getFulfillmentMode,
  getKeepsakeProduct,
  verifyFulfillmentCost,
} from "../../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const owner = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    if (!url || !anonKey || !serviceKey || !owner) {
      return reply({
        error: "Order management is not configured.",
      }, 503);
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply({
        error: "Please sign in.",
      }, 401);
    }

    const authClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(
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

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: orders, error: ordersError } =
      await admin
        .from("orders")
        .select(`
          id,
          product_name,
          product_type,
          quantity,
          item_price,
          shipping_amount,
          amount_paid_cents,
          currency,
          status,
          is_test,
          created_at,
          updated_at,
          design_approved_at,
          approved_artwork_hash,
          artwork_path,
          fulfillment_status,
          fulfillment_approved_at,
          fulfillment_started_at,
          fulfillment_submitted_at,
          fulfillment_attempts,
          fulfillment_error,
          artwork_transfer_status,
          artwork_transfer_started_at,
          artwork_transferred_at,
          artwork_transfer_error,
          printify_artwork_id,
          printify_external_id,
          printify_order_id,
          printify_product_id,
          printify_blueprint_id,
          printify_provider_id,
          printify_variant_id,
          product_creation_status,
          product_creation_started_at,
          product_creation_error,
          printify_shipping_method,
          printify_production_cost_cents,
          printify_shipping_cost_cents,
          printify_tax_cents,
          printify_total_cost_cents,
          production_authorized_at,
          production_authorization_started_at,
          printify_status,
          tracking_synced_at,
          tracking_sync_error,
          printify_shipments,
          printify_fulfilled_at,
          printify_production_at,
          tracking_number,
          tracking_url,
          shipping_carrier,
          shipped_at,
          delivered_at
        `)
        .not("stripe_session_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(100);

    if (ordersError) {
      throw ordersError;
    }

    const orderIds = (orders || []).map(
      (order) => order.id
    );

    let shipping: Record<string, unknown>[] = [];

    if (orderIds.length > 0) {
      const { data, error } = await admin
        .from("order_shipping")
        .select(`
          order_id,
          recipient_name,
          email,
          phone,
          address_line1,
          address_line2,
          city,
          state,
          postal_code,
          country
        `)
        .in("order_id", orderIds);

      if (error) {
        throw error;
      }

      shipping = data || [];
    }

    const fulfillmentMode = getFulfillmentMode();

    const results = await Promise.all((orders || []).map(async (order) => {
      // Owner's Dec 5 live-payment verification purchase. Keep the Stripe
      // and accounting record intact, but never treat it as a production job.
      // All four fulfillment mutation routes already reject this exact ID.
      const excludedFromProduction =
        order.id.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a";
      const address =
        shipping.find(
          (item) => item.order_id === order.id
        ) || null;

      const shippingComplete =
        address !== null &&
        address.country === "US" &&
        [
          address.recipient_name,
          address.email,
          address.address_line1,
          address.city,
          address.state,
          address.postal_code,
        ].every(
          (value) =>
            typeof value === "string" &&
            value.trim().length > 0
        );

      // =====================================
      // UNIVERSAL PRODUCT CONFIGURATION
      // =====================================

      let maxFulfillmentCostCents: number | null =
        null;

      let productConfigurationValid = false;

      try {
        const product = await resolveKeepsakeProduct(
          order.product_type
        );

        const merch = /^merch-[1-9][0-9]{1,8}$/.test(order.product_type);
        const paidTotal = Number(order.amount_paid_cents);
        const chargedShipping = Math.round(Number(order.shipping_amount) * 100);
        maxFulfillmentCostCents = merch && Number.isSafeInteger(paidTotal)
          ? Math.max(0,paidTotal-(Math.ceil(paidTotal*0.029)+30)-500*(merch?order.quantity:1))
          : product.maxFulfillmentCostCents;

        productConfigurationValid =
          order.printify_blueprint_id ===
            product.blueprintId &&
          order.printify_provider_id ===
            product.providerId &&
          order.printify_variant_id ===
            product.variantId &&
          (merch ? Number.isSafeInteger(order.quantity)&&order.quantity>=1&&order.quantity<=99 : order.quantity===product.quantity) &&
          order.currency === product.currency &&
          (merch
            ? Number.isSafeInteger(paidTotal) &&
              Number.isSafeInteger(chargedShipping) &&
              chargedShipping >= 0 &&
              order.item_price === product.priceCents / 100 &&
              paidTotal === product.priceCents*order.quantity + chargedShipping
            : paidTotal === product.priceCents + product.shippingCents);

      } catch {
        productConfigurationValid = false;
      }

      // =====================================
      // VERIFIED FULFILLMENT COSTS
      // =====================================

      let costsVerified = false;
      let withinCostLimit = false;

      const productionCost =
        order.printify_production_cost_cents;

      const shippingCost =
        order.printify_shipping_cost_cents;

      const taxCost =
        order.printify_tax_cents;

      const totalCost =
        order.printify_total_cost_cents;

      if (
        typeof productionCost === "number" &&
        Number.isSafeInteger(productionCost) &&
        productionCost > 0 &&
        typeof shippingCost === "number" &&
        Number.isSafeInteger(shippingCost) &&
        shippingCost >= 0 &&
        typeof taxCost === "number" &&
        Number.isSafeInteger(taxCost) &&
        taxCost >= 0 &&
        typeof totalCost === "number" &&
        Number.isSafeInteger(totalCost) &&
        totalCost ===
          productionCost + shippingCost + taxCost &&
        [1, 2, 3, 4].includes(
          order.printify_shipping_method
        ) &&
        Boolean(order.printify_order_id) &&
        Boolean(order.printify_product_id) &&
        order.product_creation_status === "created"
      ) {
        costsVerified = true;

        try {
          const isMerch = /^merch-[1-9][0-9]{1,8}$/.test(order.product_type);
          if (isMerch) {
            // Customer-paid shipping must be counted in the actual paid
            // budget, not the merchandise price-only configuration.
            const totalPaid = Number(order.amount_paid_cents);
            const fee = Math.ceil(totalPaid * 0.029) + 30;
            if (!Number.isSafeInteger(totalPaid) ||
                totalPaid - (productionCost + shippingCost + taxCost) - fee < 500*order.quantity)
              throw new Error("Merchandise paid-order contribution is too low.");
          } else {
            verifyFulfillmentCost(
              order.product_type,
              productionCost,
              shippingCost,
              taxCost
            );
          }

          withinCostLimit = true;

        } catch {
          withinCostLimit = false;
        }
      }

      // =====================================
      // ESTIMATED PROFIT
      // =====================================

      let estimatedStripeFeeCents: number | null =
        null;

      let estimatedProfitCents: number | null =
        null;

      if (
        costsVerified &&
        typeof totalCost === "number" &&
        typeof order.amount_paid_cents === "number" &&
        Number.isSafeInteger(order.amount_paid_cents) &&
        order.amount_paid_cents > 0 &&
        order.currency === "usd"
      ) {
        estimatedStripeFeeCents =
          Math.round(
            order.amount_paid_cents * 0.029
          ) + 30;

        estimatedProfitCents =
          order.amount_paid_cents -
          totalCost -
          estimatedStripeFeeCents;
      }

      // =====================================
      // ORDER ELIGIBILITY
      // =====================================

      const eligibleLiveOrder =
        !excludedFromProduction &&
        order.is_test === false &&
        order.status === "paid" &&
        Number(order.amount_paid_cents) > 0 &&
        productConfigurationValid &&
        Boolean(order.design_approved_at) &&
        Boolean(order.fulfillment_approved_at) &&
        Boolean(order.approved_artwork_hash) &&
        Boolean(
          order.artwork_path?.startsWith("live/")
        ) &&
        shippingComplete;

      const canTransferArtwork =
        fulfillmentMode !== "disabled" &&
        eligibleLiveOrder &&
        order.fulfillment_status === "not_submitted" &&
        order.artwork_transfer_status === "not_uploaded" &&
        !order.printify_artwork_id &&
        !order.printify_order_id;

      const productCreationAvailable =
        (
          order.product_creation_status === "not_created" &&
          !order.printify_product_id
        ) ||
        (
          order.product_creation_status === "created" &&
          Boolean(order.printify_product_id)
        );

      const canCreatePrintifyOrder =
        fulfillmentMode !== "disabled" &&
        eligibleLiveOrder &&
        productCreationAvailable &&
        order.fulfillment_status === "not_submitted" &&
        order.artwork_transfer_status === "uploaded" &&
        Boolean(order.artwork_transferred_at) &&
        Boolean(order.printify_artwork_id) &&
        !order.printify_order_id &&
        !order.printify_external_id;

      const canAuthorizeProduction =
        fulfillmentMode !== "disabled" &&
        eligibleLiveOrder &&
        costsVerified &&
        withinCostLimit &&
        order.fulfillment_status === "created" &&
        order.product_creation_status === "created" &&
        Boolean(order.printify_product_id) &&
        order.artwork_transfer_status === "uploaded" &&
        Boolean(order.artwork_transferred_at) &&
        Boolean(order.printify_artwork_id) &&
        Boolean(order.printify_order_id) &&
        order.printify_external_id === order.id &&
        !order.production_authorized_at &&
        !order.production_authorization_started_at &&
        !order.fulfillment_submitted_at;

      const shippingNames: Record<number, string> = {
        1: "Standard",
        2: "Priority",
        3: "Express",
        4: "Economy",
      };

      return {
        ...order,
        excludedFromProduction,

        shipping: address,
        shippingComplete,

        productConfigurationValid,

        maxFulfillmentCostCents,

        costsVerified,
        withinCostLimit,

        estimatedStripeFeeCents,
        estimatedProfitCents,

        shippingMethodName:
          shippingNames[
            order.printify_shipping_method
          ] || null,

        canTransferArtwork,
        canCreatePrintifyOrder,
        canAuthorizeProduction,
      };
    }));

    return reply({
      success: true,
      orders: results,
      count: results.length,
      fulfillmentMode,
      readOnly: true,
    });

  } catch (error) {
    console.error(
      "Admin order retrieval failed:",
      error
    );

    return reply({
      error: "Unable to retrieve orders.",
    }, 500);
  }
}
