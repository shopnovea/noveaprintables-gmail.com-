import {resolveKeepsakeProduct} from "../../../../lib/baby-kids-product";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import {
  getFulfillmentMode,
  getKeepsakeProduct,
} from "../../../../lib/keepsake-config";

import {
  createPersonalizedProduct,
} from "../../../../lib/printify-products";
import { uploadDuplexSides } from "../../../../lib/printify-artwork";
import { parseMerchType, DUPLEX_SPOT } from "../../../../lib/merch-product-type";

import {
  createPrintifyOrder,
  verifyPrintifyOrderCost,
  PrintifyCostsPending,
} from "../../../../lib/printify-orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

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
        error: "Order creation is not configured.",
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

    if (getFulfillmentMode() === "disabled") {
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

    // Live checkout verification order: never send to production.
    if (orderId.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a") {
      return reply({ error: "This live test order is permanently excluded from fulfillment." }, 409);
    }

    if (body.confirmed !== true) {
      return reply({
        error: "Order creation must be confirmed.",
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
      if (order.fulfillment_status === "review_required") {
        return reply({
          error: "Existing Printify order requires manual review.",
          automaticRetry: false,
        }, 409);
      }

      return reply({
        success: true,
        alreadyCreated: true,
        printifyOrderId: order.printify_order_id,
        fulfillmentStatus: order.fulfillment_status,
        productionRequested: false,
      });
    }

    const product = await resolveKeepsakeProduct(
      order.product_type
    );

    if (
      order.printify_blueprint_id !== product.blueprintId ||
      order.printify_provider_id !== product.providerId ||
      order.printify_variant_id !== product.variantId ||
      order.quantity !== product.quantity ||
      order.amount_paid_cents !==
        (order.product_type.startsWith("merch-") ?
          Math.round((Number(order.item_price)+Number(order.shipping_amount))*100) :
          product.priceCents + product.shippingCents) ||
      (order.product_type.startsWith("merch-") &&
       (order.item_price !== product.priceCents/100 ||
        !Number.isSafeInteger(order.amount_paid_cents) ||
        !Number.isFinite(Number(order.shipping_amount)))) ||
      order.currency !== product.currency
    ) {
      return reply({
        error: "Product configuration does not match.",
      }, 409);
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
        error: "Order is not eligible for fulfillment.",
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

    // =====================================
    // 1. CREATE PERSONALIZED PRODUCT
    // =====================================

    let printifyProductId: string | null =
      order.printify_product_id || null;

    if (
      !printifyProductId ||
      order.product_creation_status !== "created"
    ) {
      if (
        order.product_creation_status !== "not_created" ||
        printifyProductId
      ) {
        return reply({
          error: "Product creation requires manual review.",
          automaticRetry: false,
        }, 409);
      }

      const {
        data: productClaimed,
        error: productClaimError,
      } = await admin.rpc(
        "claim_product_creation",
        {
          p_order_id: orderId,
        }
      );

      if (
        productClaimError ||
        productClaimed !== true
      ) {
        return reply({
          error: "Product could not be reserved.",
        }, 409);
      }

      try {
        const {
          data: reservedProduct,
          error: reservedProductError,
        } = await admin
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq("product_creation_status", "creating")
          .eq("is_test", false)
          .eq("status", "paid")
          .single();

        if (
          reservedProductError ||
          !reservedProduct ||
          !reservedProduct.fulfillment_approved_at ||
          !reservedProduct.design_approved_at ||
          !reservedProduct.printify_artwork_id ||
          reservedProduct.printify_artwork_id !==
            order.printify_artwork_id ||
          reservedProduct.approved_artwork_hash !==
            order.approved_artwork_hash ||
          reservedProduct.product_type !==
            order.product_type ||
          reservedProduct.artwork_transfer_status !==
            "uploaded" ||
          reservedProduct.fulfillment_status !==
            "not_submitted" ||
          reservedProduct.printify_product_id ||
          reservedProduct.printify_order_id
        ) {
          throw new Error(
            "Reserved product is unavailable."
          );
        }

        // Front & back cards (owner 12/29): send each side as its own picture.
        let duplexSides: { front: string; back: string } | undefined;
        if (parseMerchType(reservedProduct.product_type)?.spot === DUPLEX_SPOT) {
          const file = await admin.storage.from("customer-artwork").download(reservedProduct.artwork_path);
          if (file.error || !file.data) throw new Error("Approved artwork is unavailable.");
          duplexSides = await uploadDuplexSides(orderId, Buffer.from(await file.data.arrayBuffer()),
            reservedProduct.approved_artwork_hash, reservedProduct.print_width, reservedProduct.print_height);
        }
        const personalized =
          await createPersonalizedProduct({
            orderId,
            productType: reservedProduct.product_type,
            artworkId:
              reservedProduct.printify_artwork_id,
            ...(duplexSides ? { duplexSides } : {}),
          });

        printifyProductId = personalized.id;

        const {
          data: productUpdated,
          error: productUpdateError,
        } = await admin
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

        if (
          productUpdateError ||
          !productUpdated
        ) {
          throw new Error(
            "Unable to record personalized product."
          );
        }

      } catch {
        const { error: reviewError } =
          await admin
            .from("orders")
            .update({
              ...(printifyProductId
                ? {
                    printify_product_id:
                      printifyProductId,
                  }
                : {}),
              product_creation_status:
                "review_required",
              product_creation_error:
                "Review Printify before retrying product creation.",
              updated_at: new Date().toISOString(),
            })
            .eq("id", orderId)
            .eq("product_creation_status", "creating");

        if (reviewError) {
          console.error(
            "Product reconciliation required:",
            orderId
          );
        }

        return reply({
          error: "Product creation requires manual review.",
          automaticRetry: false,
        }, 502);
      }
    }

    // =====================================
    // 2. RESERVE PRINTIFY ORDER
    // =====================================

    const {
      data: orderClaimed,
      error: orderClaimError,
    } = await admin.rpc(
      "claim_keepsake_order",
      {
        p_order_id: orderId,
      }
    );

    if (
      orderClaimError ||
      orderClaimed !== true
    ) {
      return reply({
        error: "Order could not be reserved.",
      }, 409);
    }

    let printifyOrderId: string | null = null;

    let recordedQuote: {
      printify_shipping_method: number;
      printify_production_cost_cents: number;
      printify_shipping_cost_cents: number;
    } | null = null;

    // =====================================
    // 3. SELECT SHIPPING AND CREATE ORDER
    // =====================================

    try {
      const {
        data: reserved,
        error: reservedError,
      } = await admin
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .eq("fulfillment_status", "processing")
        .single();

      if (
        reservedError ||
        !reserved ||
        reserved.printify_product_id !==
          printifyProductId ||
        reserved.product_creation_status !==
          "created" ||
        reserved.approved_artwork_hash !==
          order.approved_artwork_hash ||
        reserved.printify_artwork_id !==
          order.printify_artwork_id ||
        reserved.stripe_payment_intent_id !==
          order.stripe_payment_intent_id ||
        reserved.amount_paid_cents !==
          order.amount_paid_cents ||
        reserved.product_type !==
          order.product_type
      ) {
        throw new Error(
          "Reserved order is unavailable."
        );
      }

      const result = await createPrintifyOrder(
        reserved,
        shipping
      );

      printifyOrderId = result.id;

      recordedQuote = {
        printify_shipping_method:
          result.shippingMethod,
        printify_production_cost_cents:
          result.productionCostCents,
        printify_shipping_cost_cents:
          result.shippingCostCents,
      };

      const {
        data: recorded,
        error: recordError,
      } = await admin
        .from("orders")
        .update({
          printify_order_id: printifyOrderId,
          ...recordedQuote,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .eq("fulfillment_status", "processing")
        .select("*")
        .maybeSingle();

      if (recordError || !recorded) {
        throw new Error(
          "Unable to record Printify order."
        );
      }

      // =====================================
      // 4. VERIFY FINAL COST INCLUDING TAX
      // =====================================

      let costs;
      try {
        costs = await verifyPrintifyOrderCost(recorded);
      } catch (error) {
        if (!(error instanceof PrintifyCostsPending)) throw error;
        // The Printify order exists; tax is still being calculated. Record it
        // as created; the scheduled check finishes it a few minutes later.
        const { data: waiting } = await admin.from("orders").update({
          fulfillment_status: "created", fulfillment_error: null,
          updated_at: new Date().toISOString(),
        }).eq("id", orderId).eq("fulfillment_status", "processing")
          .eq("printify_order_id", printifyOrderId).select("id").maybeSingle();
        if (!waiting) throw new Error("Unable to record Printify order.");
        return reply({ success: true, orderId, printifyOrderId,
          message: "Printify order created. Printify is still calculating tax; this order finishes automatically in a few minutes." });
      }

      const {
        data: completed,
        error: completeError,
      } = await admin
        .from("orders")
        .update({
          fulfillment_status: "created",
          fulfillment_error: null,

          printify_shipping_method:
            costs.shippingMethod,

          printify_production_cost_cents:
            costs.productionCostCents,

          printify_shipping_cost_cents:
            costs.shippingCostCents,

          printify_tax_cents:
            costs.taxCents,

          printify_total_cost_cents:
            costs.totalCostCents,

          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)
        .eq("fulfillment_status", "processing")
        .eq("printify_order_id", printifyOrderId)
        .select("id")
        .maybeSingle();

      if (completeError || !completed) {
        throw new Error(
          "Unable to record verified fulfillment costs."
        );
      }

      return reply({
        success: true,
        orderId,
        printifyProductId,
        printifyOrderId,

        fulfillmentStatus: "created",

        shippingMethod:
          costs.shippingMethod,

        shippingName:
          result.shippingName,

        productionCostCents:
          costs.productionCostCents,

        shippingCostCents:
          costs.shippingCostCents,

        taxCents:
          costs.taxCents,

        totalCostCents:
          costs.totalCostCents,

        maxFulfillmentCostCents:
          product.maxFulfillmentCostCents,

        productionRequested: false,
      });

    } catch (failure) {
      const { error: reviewError } =
        await admin
          .from("orders")
          .update({
            ...(printifyOrderId
              ? {
                  printify_order_id:
                    printifyOrderId,
                }
              : {}),

            ...(recordedQuote || {}),

            fulfillment_status:
              "review_required",

            fulfillment_error:
              "Order or fulfillment costs require manual review. Do not retry before checking Printify." +
              (failure instanceof Error && failure.message ? " Reason: " + failure.message.slice(0, 200) : ""),

            updated_at: new Date().toISOString(),
          })
          .eq("id", orderId)
          .eq("fulfillment_status", "processing");

      if (reviewError) {
        console.error(
          "Order reconciliation required:",
          orderId
        );
      }

      return reply({
        error: "Order creation or costs require manual review.",
        automaticRetry: false,
        productionRequested: false,
      }, 502);
    }

  } catch {
    return reply({
      error: "Unable to complete Printify order creation.",
    }, 500);
  }
}
