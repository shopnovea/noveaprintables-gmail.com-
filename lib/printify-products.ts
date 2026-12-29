import {resolveKeepsakeProduct} from "./baby-kids-product";
import "server-only";
import { footwearPlacement } from "./footwear-print";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

import {
  getFulfillmentMode,
  getKeepsakeProduct,
} from "./keepsake-config";
import {requireUSPrintifyProvider} from "./us-supplier-only";

type ProductRequest = {
  orderId: string;
  productType: string;
  artworkId: string;
  /** Front & back cards (owner 12/29): Printify uploads of each half. */
  duplexSides?: { front: string; back: string };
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
  print_areas?: {
    variant_ids: number[];
    placeholders: {
      position: string;
      images: {id:string; x:number; y:number; scale:number; angle:number}[];
    }[];
  }[];
};

export async function createPersonalizedProduct(
  request: ProductRequest
): Promise<PrintifyProduct> {

  // Owner controls remain manual-only; the authenticated cron uses these
  // same strict supplier/print guards in automatic mode.
  if (getFulfillmentMode() === "disabled") {
    throw new Error("Fulfillment is disabled.");
  }

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(request.orderId)
  ) {
    throw new Error("Invalid order ID.");
  }

  const product=await resolveKeepsakeProduct(request.productType);
  // Reconfirm the supplier is U.S.-based before creating a Printify
  // product for fulfillment, even if checkout verified it earlier.
  await requireUSPrintifyProvider(product.providerId);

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

  // Front & back cards need both halves, each the size of one side.
  let duplexSides: { front: string; back: string } | null = null;
  if (product.duplex) {
    const sides = request.duplexSides;
    if (!sides?.front || !sides?.back) throw new Error("Both card sides are required.");
    for (const id of [sides.front, sides.back]) {
      const up = await printifyRequest<PrintifyArtwork>(`/uploads/${encodeURIComponent(id)}.json`);
      if (up.id !== id || up.width !== product.printWidth || up.height !== product.printHeight / 2 || up.mime_type !== "image/png")
        throw new Error("Card side artwork could not be verified.");
    }
    duplexSides = sides;
  }

  const { shopId } = getPrintifyConfig();

  // Shoes (owner 12/27): the design prints on both shoes, right way up on slides.
  let positions = product.printPositions ?? [product.printPosition];
  let angle = 0;
  try {
    const catalog = await printifyRequest<{ variants?: { id: number; placeholders?: { position?: string }[] }[] } | { id: number; placeholders?: { position?: string }[] }[]>(
      `/catalog/blueprints/${product.blueprintId}/print_providers/${product.providerId}/variants.json`);
    const list = Array.isArray(catalog) ? catalog : catalog.variants ?? [];
    const all = (list.find(v => v.id === product.variantId)?.placeholders ?? []).map(p => p.position ?? "").filter(Boolean);
    const shoe = footwearPlacement(product.name, all, positions[0]);
    if (shoe) { positions = shoe.positions; angle = shoe.angle; }
  } catch { /* keep the normal print spot */ }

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

        is_economy_shipping_enabled: product.shippingPreference === "cheapest" && product.basicShippingMethod !== "standard",

        variants: [
          {
            id: product.variantId,
            price: product.priceCents,
            is_enabled: true,
          },
        ],

        // Multi-sided specialty ornaments use the SAME explicitly approved
        // customer artwork on both printable sides. A single artwork file must
        // match the exact dimensions of every listed Printify placeholder.
        print_areas: [
          {
            variant_ids: [product.variantId],
            // Front & back (owner 12/29): each half of the approved file was
            // uploaded on its own; each prints centered on its side.
            placeholders: product.duplex
              ? (["front","back"] as const).map(position=>({
                  position,
                  ...(product.decorationMethod?{decoration_method:product.decorationMethod}:{}),
                  images:[{id:duplexSides![position],x:0.5,y:0.5,scale:1,angle:0}]
                }))
              : positions.map(
              position=>({
                position,
                ...(product.decorationMethod?{decoration_method:product.decorationMethod}:{}),
                images:[{id:artwork.id,x:0.5,y:0.5,scale:1,angle}]
              })
            ),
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

  // Verify that Printify received the original print-sized image at the
  // exact centered position requested. This catches silent changes in the
  // supplier product setup before the order is submitted for manufacturing.
  // Other products retain their existing approval flow; this additional
  // fail-closed check addresses the observed mouse pad placement complaint.
  if (request.productType === "mouse-pad") {
    const areas = result.print_areas?.filter(area =>
      Array.isArray(area.variant_ids) && area.variant_ids.includes(product.variantId)
    ) ?? [];
    const front = areas.flatMap(area => area.placeholders ?? [])
      .find(area => area.position === product.printPosition);
    const placements = front?.images ?? [];
    if (placements.length !== 1 ||
        placements[0].id !== request.artworkId ||
        placements[0].x !== 0.5 ||
        placements[0].y !== 0.5 ||
        placements[0].scale !== 1 ||
        placements[0].angle !== 0) {
      throw new Error("Printify did not confirm the approved, centered mouse pad print placement. Production is blocked pending review.");
    }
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
