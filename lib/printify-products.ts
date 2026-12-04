import "server-only";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

import {
  getFulfillmentMode,
  KEEPSAKE_PRODUCTS,
} from "./keepsake-config";

type ProductRequest = {
  orderId: string;
  productType: string;
  artworkId: string;
};

type PrintifyArtwork = {
  id: string;
  width: number;
  height: number;
  mime_type: string;
};

type PrintifyProduct = {
  id: string;
  title: string;
  visible: boolean;
  blueprint_id: number;
  print_provider_id: number;
  is_economy_shipping_eligible?: boolean;
  is_economy_shipping_enabled?: boolean;
  variants: {
    id: number;
    price: number;
    cost?: number;
    is_enabled: boolean;
    is_available?: boolean;
  }[];
};

export async function createPersonalizedProduct(
  request: ProductRequest
): Promise<PrintifyProduct> {

  if (getFulfillmentMode() !== "manual") {
    throw new Error(
      "Manual fulfillment is not enabled."
    );
  }

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(request.orderId)
  ) {
    throw new Error("Invalid order ID.");
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      KEEPSAKE_PRODUCTS,
      request.productType
    )
  ) {
    throw new Error("Unsupported product.");
  }

  const product =
    KEEPSAKE_PRODUCTS[
      request.productType as keyof typeof KEEPSAKE_PRODUCTS
    ];

  if (!request.artworkId?.trim()) {
    throw new Error("Approved artwork is required.");
  }

  const artwork =
    await printifyRequest<PrintifyArtwork>(
      `/uploads/${encodeURIComponent(request.artworkId)}.json`
    );

  if (
    artwork.id !== request.artworkId ||
    artwork.width !== product.printWidth ||
    artwork.height !== product.printHeight ||
    artwork.mime_type !== "image/png"
  ) {
    throw new Error(
      "Approved artwork could not be verified."
    );
  }

  const { shopId } = getPrintifyConfig();

  const result =
    await printifyRequest<PrintifyProduct>(
      `/shops/${shopId}/products.json`,
      "POST",
      {
        title: `${product.name} - ${request.orderId}`,

        description:
          "Personalized NOVÉA ODELIS customer design.",

        blueprint_id: product.blueprintId,

        print_provider_id: product.providerId,

        visible: false,

        is_economy_shipping_enabled: true,

        variants: [
          {
            id: product.variantId,
            price: product.priceCents,
            is_enabled: true,
          },
        ],

        print_areas: [
          {
            variant_ids: [product.variantId],

            placeholders: [
              {
                position: "front",

                images: [
                  {
                    id: artwork.id,
                    x: 0.5,
                    y: 0.5,
                    scale: 1,
                    angle: 0,
                  },
                ],
              },
            ],
          },
        ],
      }
    );

  if (
    !result?.id ||
    result.visible !== false ||
    result.blueprint_id !== product.blueprintId ||
    result.print_provider_id !== product.providerId
  ) {
    throw new Error(
      "Printify product requires manual review."
    );
  }

  const variant = result.variants?.find(
    (item) => item.id === product.variantId
  );

  if (
    !variant ||
    !variant.is_enabled ||
    variant.is_available === false
  ) {
    throw new Error(
      "Product variant requires manual review."
    );
  }

  return result;
}
