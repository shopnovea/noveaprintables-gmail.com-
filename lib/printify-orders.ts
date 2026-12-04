
import "server-only";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

import {
  getFulfillmentMode,
  KEEPSAKE_PRODUCTS,
} from "./keepsake-config";

type ShippingAddress = {
  recipient_name: string;
  email: string;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

type ApprovedOrder = {
  id: string;
  product_type: string;
  is_test: boolean;
  status: string;
  quantity: number;
  fulfillment_status: string;
  fulfillment_approved_at: string | null;
  design_approved_at: string | null;
  artwork_transfer_status: string;
  printify_artwork_id: string | null;
  printify_order_id: string | null;
  printify_external_id: string | null;
  printify_blueprint_id: number;
  printify_provider_id: number;
  printify_variant_id: number;
};

type PrintifyArtwork = {
  id: string;
  preview_url: string;
  width: number;
  height: number;
  mime_type: string;
};

type PrintifyOrder = {
  id: string;
};

export async function createPrintifyOrder(
  order: ApprovedOrder,
  shipping: ShippingAddress
): Promise<PrintifyOrder> {

  if (getFulfillmentMode() !== "manual") {
    throw new Error(
      "Manual fulfillment is not enabled."
    );
  }

  if (
    order.is_test !== false ||
    order.status !== "paid" ||
    order.fulfillment_status !== "processing" ||
    !order.fulfillment_approved_at ||
    !order.design_approved_at ||
    order.artwork_transfer_status !== "uploaded" ||
    !order.printify_artwork_id ||
    order.printify_order_id ||
    order.printify_external_id !== order.id
  ) {
    throw new Error(
      "Order is not eligible for Printify creation."
    );
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      KEEPSAKE_PRODUCTS,
      order.product_type
    )
  ) {
    throw new Error("Unsupported keepsake product.");
  }

  const product =
    KEEPSAKE_PRODUCTS[
      order.product_type as keyof typeof KEEPSAKE_PRODUCTS
    ];

  if (
    order.printify_blueprint_id !== product.blueprintId ||
    order.printify_provider_id !== product.providerId ||
    order.printify_variant_id !== product.variantId ||
    order.quantity !== product.quantity
  ) {
    throw new Error(
      "Product configuration does not match."
    );
  }

  if (
    shipping.country !== "US" ||
    !shipping.recipient_name?.trim() ||
    !shipping.email?.trim() ||
    !shipping.address_line1?.trim() ||
    !shipping.city?.trim() ||
    !shipping.state?.trim() ||
    !shipping.postal_code?.trim()
  ) {
    throw new Error(
      "Complete US shipping information is required."
    );
  }

  const names = shipping.recipient_name
    .trim()
    .split(/\s+/);

  if (names.length < 2) {
    throw new Error(
      "Recipient name requires manual review."
    );
  }

  const firstName = names.shift()!;
  const lastName = names.join(" ");

  const artwork = await printifyRequest<PrintifyArtwork>(
    `/uploads/${encodeURIComponent(order.printify_artwork_id)}.json`
  );

  if (
    artwork.id !== order.printify_artwork_id ||
    artwork.width !== product.printWidth ||
    artwork.height !== product.printHeight ||
    artwork.mime_type !== "image/png" ||
    !artwork.preview_url
  ) {
    throw new Error(
      "Printify artwork could not be verified."
    );
  }

  const imageUrl = new URL(artwork.preview_url);

  if (imageUrl.protocol !== "https:") {
    throw new Error("Invalid Printify artwork URL.");
  }

  const { shopId } = getPrintifyConfig();

  const result = await printifyRequest<PrintifyOrder>(
    `/shops/${shopId}/orders.json`,
    "POST",
    {
      external_id: order.id,
      label: `NOVEA-${order.id.slice(0, 8)}`,

      line_items: [
        {
          external_id: `${order.id}-1`,
          blueprint_id: product.blueprintId,
          print_provider_id: product.providerId,
          variant_id: product.variantId,
          quantity: order.quantity,

          print_areas: {
            front: artwork.preview_url,
          },
        },
      ],

      shipping_method: 1,
      is_printify_express: false,
      is_economy_shipping: false,
      send_shipping_notification: false,

      address_to: {
        first_name: firstName,
        last_name: lastName,
        email: shipping.email,
        phone: shipping.phone || "",
        country: "US",
        region: shipping.state,
        address1: shipping.address_line1,
        address2: shipping.address_line2 || "",
        city: shipping.city,
        zip: shipping.postal_code,
      },
    }
  );

  if (!result?.id) {
    throw new Error(
      "Printify order creation requires manual review."
    );
  }

  return result;
}

type PrintifyOrderDetails = {
  id: string;
  external_id: string;
  status: string;
};

export async function authorizePrintifyProduction(
  order: ApprovedOrder
): Promise<void> {

  if (getFulfillmentMode() !== "manual") {
    throw new Error(
      "Manual fulfillment is not enabled."
    );
  }

  if (
    order.is_test !== false ||
    order.status !== "paid" ||
    order.fulfillment_status !== "authorizing" ||
    !order.fulfillment_approved_at ||
    !order.design_approved_at ||
    order.artwork_transfer_status !== "uploaded" ||
    !order.printify_artwork_id ||
    !order.printify_order_id ||
    order.printify_external_id !== order.id
  ) {
    throw new Error(
      "Order is not eligible for production."
    );
  }

  const { shopId } = getPrintifyConfig();

  const printifyOrderId = encodeURIComponent(
    order.printify_order_id
  );

  const existing =
    await printifyRequest<PrintifyOrderDetails>(
      `/shops/${shopId}/orders/${printifyOrderId}.json`
    );

  if (
    existing.id !== order.printify_order_id ||
    existing.external_id !== order.id
  ) {
    throw new Error(
      "Printify order identity does not match."
    );
  }

  if (existing.status !== "on-hold") {
    throw new Error(
      "Printify order requires manual status review."
    );
  }

  await printifyRequest<unknown>(
    `/shops/${shopId}/orders/${printifyOrderId}/send_to_production.json`,
    "POST"
  );
}
