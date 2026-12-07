import { LARGE_ARTWORK_LIMIT } from "./artwork-limits";

import "server-only";

import { createHash } from "node:crypto";
import { printifyRequest } from "./printify";
import { getFulfillmentMode } from "./keepsake-config";

type ArtworkUpload = {
  id: string;
  file_name: string;
  width: number;
  height: number;
  mime_type: string;
};

export async function uploadApprovedArtwork(
  orderId: string,
  bytes: Buffer,
  approvedHash: string,
  expectedWidth: number,
  expectedHeight: number
): Promise<ArtworkUpload> {

  if (getFulfillmentMode() === "disabled") {
    throw new Error("Fulfillment is disabled.");
  }

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
  ) {
    throw new Error("Invalid order ID.");
  }

  if (
    bytes.length < 33 ||
    bytes.length > LARGE_ARTWORK_LIMIT
  ) {
    throw new Error("Invalid artwork file size.");
  }

  const signature = Buffer.from([
    137, 80, 78, 71, 13, 10, 26, 10
  ]);

  if (
    !bytes.subarray(0, 8).equals(signature) ||
    bytes.toString("ascii", 12, 16) !== "IHDR"
  ) {
    throw new Error("Artwork must be a PNG.");
  }

  const hash = createHash("sha256")
    .update(bytes)
    .digest("hex");

  if (hash !== approvedHash) {
    throw new Error(
      "Artwork does not match customer approval."
    );
  }

  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);

  if (
    width !== expectedWidth ||
    height !== expectedHeight
  ) {
    throw new Error("Invalid artwork dimensions.");
  }

  const result = await printifyRequest<ArtworkUpload>(
    "/uploads/images.json",
    "POST",
    {
      file_name: `NOVEA-${orderId}.png`,
      contents: bytes.toString("base64"),
    }
  );

  if (
    !result?.id ||
    result.width !== expectedWidth ||
    result.height !== expectedHeight ||
    result.mime_type !== "image/png"
  ) {
    throw new Error(
      "Printify artwork verification failed."
    );
  }

  return result;
}
