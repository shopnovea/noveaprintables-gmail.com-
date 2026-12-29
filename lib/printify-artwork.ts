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

/** Owner 12/29 Front & back cards: the approved file is both sides stacked
 * (front on top). Each half goes to Printify as its own exact-size image, so
 * every side is placed the same proven way (centered, scale 1). */
export async function uploadDuplexSides(
  orderId: string, bytes: Buffer, approvedHash: string, expectedWidth: number, expectedHeight: number
): Promise<{ front: string; back: string }> {
  if (getFulfillmentMode() === "disabled") throw new Error("Fulfillment is disabled.");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) throw new Error("Invalid order ID.");
  if (createHash("sha256").update(bytes).digest("hex") !== approvedHash) throw new Error("Artwork does not match customer approval.");
  if (bytes.length < 33 || bytes.readUInt32BE(16) !== expectedWidth || bytes.readUInt32BE(20) !== expectedHeight || expectedHeight % 2 !== 0)
    throw new Error("Invalid artwork dimensions.");
  const sharp = (await import("sharp")).default;
  const half = expectedHeight / 2;
  const out: Record<"front" | "back", string> = { front: "", back: "" };
  for (const [side, top] of [["front", 0], ["back", half]] as const) {
    const png = await sharp(bytes).extract({ left: 0, top, width: expectedWidth, height: half }).png().toBuffer();
    const r = await printifyRequest<ArtworkUpload>("/uploads/images.json", "POST",
      { file_name: `NOVEA-${orderId}-${side}.png`, contents: png.toString("base64") });
    if (!r?.id || r.width !== expectedWidth || r.height !== half || r.mime_type !== "image/png")
      throw new Error("Printify artwork verification failed.");
    out[side] = r.id;
  }
  return out;
}
