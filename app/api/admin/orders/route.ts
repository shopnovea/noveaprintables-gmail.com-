
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getFulfillmentMode } from "../../../../lib/keepsake-config";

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
      return reply(
        { error: "Order management is not configured." },
        503
      );
    }

    const authorization =
      request.headers.get("authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply({ error: "Please sign in." }, 401);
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
      return reply({ error: "Access denied." }, 403);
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

    const results = (orders || []).map((order) => {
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

      const eligibleLiveOrder =
        order.is_test === false &&
        order.status === "paid" &&
        Number(order.amount_paid_cents) > 0 &&
        Boolean(order.design_approved_at) &&
        Boolean(order.fulfillment_approved_at) &&
        Boolean(order.artwork_path?.startsWith("live/")) &&
        shippingComplete;

      const canTransferArtwork =
        fulfillmentMode !== "disabled" &&
        eligibleLiveOrder &&
        order.fulfillment_status === "not_submitted" &&
        order.artwork_transfer_status === "not_uploaded" &&
        !order.printify_artwork_id &&
        !order.printify_order_id;

      const canCreatePrintifyOrder =
        fulfillmentMode === "manual" &&
        eligibleLiveOrder &&
        order.fulfillment_status === "not_submitted" &&
        order.artwork_transfer_status === "uploaded" &&
        Boolean(order.artwork_transferred_at) &&
        Boolean(order.printify_artwork_id) &&
        !order.printify_order_id &&
        !order.printify_external_id;

      const canAuthorizeProduction =
        fulfillmentMode === "manual" &&
        eligibleLiveOrder &&
        order.fulfillment_status === "created" &&
        order.artwork_transfer_status === "uploaded" &&
        Boolean(order.artwork_transferred_at) &&
        Boolean(order.printify_artwork_id) &&
        Boolean(order.printify_order_id) &&
        order.printify_external_id === order.id &&
        !order.production_authorized_at &&
        !order.fulfillment_submitted_at;

      return {
        ...order,
        shipping: address,
        shippingComplete,
        canTransferArtwork,
        canCreatePrintifyOrder,
        canAuthorizeProduction,
      };
    });

    return reply({
      success: true,
      orders: results,
      count: results.length,
      fulfillmentMode,
      readOnly: true,
    });

  } catch (error) {
    console.error("Admin order retrieval failed:", error);

    return reply(
      { error: "Unable to retrieve orders." },
      500
    );
  }
}
