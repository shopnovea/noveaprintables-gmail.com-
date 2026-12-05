
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyTracking } from "../../../../lib/printify-tracking";
import { notifyCustomerOfTracking } from "../../../../lib/shipment-email";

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
        error: "Tracking synchronization is not configured."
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

    const body = await request.json();
    const orderId = body.orderId;

    if (
      typeof orderId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
    ) {
      return reply({ error: "Invalid order ID." }, 400);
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

    if (
      order.is_test !== false ||
      !order.printify_order_id ||
      order.printify_external_id !== order.id
    ) {
      return reply({
        error: "No eligible live Printify order."
      }, 409);
    }

    try {
      const tracking = await getPrintifyTracking(
        order.id,
        order.printify_order_id
      );

      const shipments = tracking.shipments;

      const firstShipment = shipments.find(
        shipment => shipment.tracking_number
      );
      const newlyTrackable = Boolean(
        firstShipment?.tracking_number &&
        !order.tracking_number &&
        tracking.printify_status === "fulfilled"
      );

      const allDelivered =
        shipments.length > 0 &&
        shipments.every(
          shipment => Boolean(shipment.delivered_at)
        ) &&
        tracking.printify_status === "fulfilled";

      const now = new Date().toISOString();

      const updates: Record<string, unknown> = {
        printify_status: tracking.printify_status,
        printify_shipments: shipments,
        printify_fulfilled_at:
          tracking.fulfilled_at ||
          order.printify_fulfilled_at,
        printify_production_at:
          tracking.sent_to_production_at ||
          order.printify_production_at,
        tracking_synced_at: now,
        tracking_sync_error: null,
        updated_at: now,
      };

      if (firstShipment) {
        updates.tracking_number =
          firstShipment.tracking_number;

        updates.tracking_url =
          firstShipment.tracking_url;

        updates.shipping_carrier =
          firstShipment.carrier;
      }

      if (
        tracking.printify_status === "fulfilled" &&
        tracking.fulfilled_at &&
        !order.shipped_at
      ) {
        updates.shipped_at = tracking.fulfilled_at;
      }

      if (allDelivered && !order.delivered_at) {
        const dates = shipments
          .map(shipment => shipment.delivered_at)
          .filter(
            (date): date is string =>
              typeof date === "string"
          )
          .sort();

        updates.delivered_at =
          dates[dates.length - 1];
      }

      const { data: updated, error: updateError } =
        await admin
          .from("orders")
          .update(updates)
          .eq("id", orderId)
          .eq("is_test", false)
          .eq(
            "printify_order_id",
            order.printify_order_id
          )
          .select("id")
          .maybeSingle();

      if (updateError || !updated) {
        throw new Error(
          "Tracking information could not be saved."
        );
      }

      // Notify only on the first saved tracking number. Email problems do
      // not affect the recorded Printify shipment or owner approval.
      if (newlyTrackable && firstShipment?.tracking_number) {
        try {
          const { data: recipient, error: recipientError } = await admin
            .from("order_shipping")
            .select("email")
            .eq("order_id", order.id)
            .maybeSingle();
          if (!recipientError && recipient?.email) {
            notifyCustomerOfTracking({
              orderId: order.id,
              buyerId: order.buyer_id,
              customerEmail: recipient.email,
              productName: order.product_name || "Personalized NOVÉA product",
              trackingNumber: firstShipment.tracking_number,
              trackingUrl: firstShipment.tracking_url,
              carrier: firstShipment.carrier,
              isTest: false
            });
          } else {
            console.warn("NOVÉA shipment notification needs an email recipient review.");
          }
        } catch {
          console.error("NOVÉA shipment notification could not be scheduled.");
        }
      }

      return reply({
        success: true,
        orderId,
        printifyStatus: tracking.printify_status,
        shipments,
        syncedAt: now,
      });

    } catch {
      await admin
        .from("orders")
        .update({
          tracking_sync_error:
            "Tracking synchronization failed. Review the Printify order.",
        })
        .eq("id", orderId)
        .eq(
          "printify_order_id",
          order.printify_order_id
        );

      return reply({
        error: "Tracking synchronization failed."
      }, 502);
    }

  } catch {
    return reply({
      error: "Unable to synchronize tracking."
    }, 500);
  }
}
