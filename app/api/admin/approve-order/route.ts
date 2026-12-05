
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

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
        error: "Order approval is not configured."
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

    // Live checkout verification order: never send to production.
    if (orderId.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a") {
      return reply({ error: "This live test order is permanently excluded from fulfillment." }, 409);
    }

    if (body.confirmed !== true) {
      return reply({
        error: "Production approval must be confirmed."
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
        error: "Test orders cannot be approved for production."
      }, 400);
    }

    if (
      order.status !== "paid" ||
      !order.stripe_session_id ||
      !order.stripe_payment_intent_id ||
      !Number.isInteger(order.amount_paid_cents) ||
      order.amount_paid_cents <= 0
    ) {
      return reply({
        error: "A verified paid order is required."
      }, 400);
    }

    if (
      order.fulfillment_status !== "not_submitted" ||
      order.printify_order_id
    ) {
      return reply({
        error: "This order has already entered fulfillment."
      }, 409);
    }

    if (
      !order.design_approved_at ||
      !order.approved_artwork_hash ||
      !order.artwork_path ||
      !order.approval_version ||
      !order.artwork_path.startsWith("live/")
    ) {
      return reply({
        error: "Customer artwork approval is missing."
      }, 400);
    }

    if (
      !order.printify_blueprint_id ||
      !order.printify_provider_id ||
      !order.printify_variant_id ||
      !order.print_width ||
      !order.print_height ||
      !order.product_type ||
      !Number.isInteger(order.quantity) ||
      order.quantity < 1
    ) {
      return reply({
        error: "Product configuration is incomplete."
      }, 400);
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
      !shipping.recipient_name?.trim() ||
      !shipping.email?.trim() ||
      !shipping.address_line1?.trim() ||
      !shipping.city?.trim() ||
      !shipping.state?.trim() ||
      !shipping.postal_code?.trim() ||
      shipping.country !== "US"
    ) {
      return reply({
        error: "Complete US shipping information is required."
      }, 400);
    }

    const { data: artwork, error: artworkError } =
      await admin.storage
        .from("customer-artwork")
        .download(order.artwork_path);

    if (artworkError || !artwork) {
      return reply({
        error: "Approved artwork could not be retrieved."
      }, 400);
    }

    const bytes = Buffer.from(
      await artwork.arrayBuffer()
    );

    const hash = createHash("sha256")
      .update(bytes)
      .digest("hex");

    if (hash !== order.approved_artwork_hash) {
      return reply({
        error: "Artwork does not match the approved design."
      }, 409);
    }

    const signature = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]);

    if (
      bytes.length < 33 ||
      !bytes.subarray(0, 8).equals(signature) ||
      bytes.toString("ascii", 12, 16) !== "IHDR" ||
      bytes.readUInt32BE(16) !== order.print_width ||
      bytes.readUInt32BE(20) !== order.print_height
    ) {
      return reply({
        error: "Artwork dimensions or format are invalid."
      }, 400);
    }

    if (order.fulfillment_approved_at) {
      return reply({
        success: true,
        alreadyApproved: true,
        approvedAt: order.fulfillment_approved_at,
        submittedToPrintify: false,
      });
    }

    const approvedAt = new Date().toISOString();

    const { data: updated, error: updateError } =
      await admin
        .from("orders")
        .update({
          fulfillment_approved_at: approvedAt,
          updated_at: approvedAt,
        })
        .eq("id", orderId)
        .eq("is_test", false)
        .eq("status", "paid")
        .eq("fulfillment_status", "not_submitted")
        .eq("approved_artwork_hash", hash)
        .is("printify_order_id", null)
        .is("fulfillment_approved_at", null)
        .select("id, fulfillment_approved_at")
        .maybeSingle();

    if (updateError || !updated) {
      return reply({
        error: "Order approval could not be recorded. Refresh the order."
      }, 409);
    }

    return reply({
      success: true,
      orderId: updated.id,
      approvedAt: updated.fulfillment_approved_at,
      submittedToPrintify: false,
    });

  } catch {
    return reply({
      error: "Unable to approve this order."
    }, 500);
  }
}
