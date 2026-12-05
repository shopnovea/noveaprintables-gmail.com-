
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getFulfillmentMode } from "../../../../lib/keepsake-config";
import { uploadApprovedArtwork } from "../../../../lib/printify-artwork";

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
        error: "Artwork transfer is not configured."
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
        error: "Fulfillment is currently disabled."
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
        error: "Artwork transfer must be confirmed."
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

    if (
      order.is_test !== false ||
      order.status !== "paid" ||
      !order.stripe_session_id ||
      !order.stripe_payment_intent_id ||
      !order.fulfillment_approved_at ||
      !order.design_approved_at ||
      !order.approved_artwork_hash ||
      !order.artwork_path?.startsWith("live/") ||
      !order.print_width ||
      !order.print_height ||
      order.fulfillment_status !== "not_submitted" ||
      order.printify_order_id
    ) {
      return reply({
        error: "Order is not eligible for artwork transfer."
      }, 400);
    }

    if (
      order.artwork_transfer_status === "uploaded" &&
      order.printify_artwork_id
    ) {
      return reply({
        success: true,
        alreadyUploaded: true,
        artworkId: order.printify_artwork_id,
        submittedToProduction: false,
      });
    }

    if (
      order.artwork_transfer_status !== "not_uploaded" ||
      order.printify_artwork_id
    ) {
      return reply({
        error: "Artwork transfer requires review."
      }, 409);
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

    const { data: claimed, error: claimError } =
      await admin.rpc("claim_artwork_transfer", {
        p_order_id: orderId,
      });

    if (claimError || claimed !== true) {
      return reply({
        error: "Order could not be reserved for transfer."
      }, 409);
    }

    let uploadedId: string | null = null;

    try {
      const uploaded = await uploadApprovedArtwork(
        orderId,
        bytes,
        order.approved_artwork_hash,
        order.print_width,
        order.print_height
      );

      uploadedId = uploaded.id;

      const now = new Date().toISOString();

      const { data: updated, error: updateError } =
        await admin
          .from("orders")
          .update({
            printify_artwork_id: uploaded.id,
            artwork_transfer_status: "uploaded",
            artwork_transferred_at: now,
            artwork_transfer_error: null,
            updated_at: now,
          })
          .eq("id", orderId)
          .eq("artwork_transfer_status", "uploading")
          .select("id")
          .maybeSingle();

      if (updateError || !updated) {
        throw new Error(
          "Unable to record completed transfer."
        );
      }

      return reply({
        success: true,
        orderId,
        artworkId: uploaded.id,
        artworkTransferStatus: "uploaded",
        submittedToProduction: false,
      });

    } catch {
      const { error: reviewError } = await admin
        .from("orders")
        .update({
          ...(uploadedId
            ? { printify_artwork_id: uploadedId }
            : {}),
          artwork_transfer_status: "review_required",
          artwork_transfer_error:
            "Transfer could not be confirmed. Review before retrying.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .eq("artwork_transfer_status", "uploading");

      if (reviewError) {
        console.error(
          "Artwork transfer requires manual reconciliation:",
          orderId
        );
      }

      return reply({
        error: "Artwork transfer requires manual review.",
        automaticRetry: false,
      }, 502);
    }

  } catch {
    return reply({
      error: "Unable to process artwork transfer."
    }, 500);
  }
}
