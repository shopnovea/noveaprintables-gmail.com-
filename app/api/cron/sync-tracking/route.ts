
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { getPrintifyTracking } from "../../../../lib/printify-tracking";
import { notifyCustomerOfTracking } from "../../../../lib/shipment-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret || secret.length < 32) {
    return reply({
      error: "Automatic tracking is not configured."
    }, 503);
  }

  const supplied = Buffer.from(
    request.headers.get("authorization") || ""
  );

  const expected = Buffer.from(`Bearer ${secret}`);

  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return reply({ error: "Access denied." }, 401);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return reply({
      error: "Database is not configured."
    }, 503);
  }

  const admin = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  try {
    const cutoff = new Date(
      Date.now() - 20 * 60 * 60 * 1000
    ).toISOString();

    const { data: orders, error } = await admin
      .from("orders")
      .select(`
        id,
        buyer_id,
        product_name,
        tracking_number,
        printify_order_id,
        printify_external_id,
        printify_fulfilled_at,
        printify_production_at,
        shipped_at,
        delivered_at
      `)
      .eq("is_test", false)
      .not("printify_order_id", "is", null)
      .is("delivered_at", null)
      .or(
        `tracking_synced_at.is.null,tracking_synced_at.lt.${cutoff}`
      )
      .order("tracking_synced_at", {
        ascending: true,
        nullsFirst: true,
      })
      .limit(10);

    if (error) throw error;

    let synchronized = 0;
    let failed = 0;

    const started = Date.now();

    for (const order of orders || []) {
      if (Date.now() - started > 40000) break;

      try {
        if (
          !order.printify_order_id ||
          order.printify_external_id !== order.id
        ) {
          throw new Error("Order identity mismatch.");
        }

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

        const allDelivered =
          shipments.length > 0 &&
          shipments.every(
            shipment => Boolean(shipment.delivered_at)
          ) &&
          tracking.printify_status === "fulfilled";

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
            .eq("id", order.id)
            .eq("is_test", false)
            .eq(
              "printify_order_id",
              order.printify_order_id
            )
            .select("id")
            .maybeSingle();

        if (updateError || !updated) {
          throw new Error("Tracking update failed.");
        }

        // Send a one-time shipping update only when Printify provided new
        // verified tracking. Notification errors never interrupt the sync.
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
              console.warn("NOVÉA shipping notification needs an email recipient review.");
            }
          } catch {
            console.error("NOVÉA shipping notification could not be scheduled.");
          }
        }

        synchronized++;

      } catch {
        failed++;

        await admin
          .from("orders")
          .update({
            tracking_sync_error:
              "Automatic tracking update failed. Manual review required.",
            tracking_synced_at:
              new Date().toISOString(),
          })
          .eq("id", order.id)
          .eq("is_test", false)
          .eq(
            "printify_order_id",
            order.printify_order_id
          );
      }
    }

    return reply({
      success: failed === 0,
      synchronized,
      failed,
      remaining:
        (orders || []).length - synchronized - failed,
    });

  } catch {
    return reply({
      error: "Automatic tracking synchronization failed."
    }, 500);
  }
}
