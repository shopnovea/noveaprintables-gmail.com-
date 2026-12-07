import "server-only";
import { SPECIALTY_CATALOG } from "./specialty-catalog";

/** Exact Printify provider assignments from the owner's December 2026
 * read-only supplier lookup. Always revalidate against the live catalog. */
const PROVIDER_IDS:Record<string,number> = {
  "Double-Sided Metal Ornaments":92,
  "Engraved Leatherette Ornament":99,
  "Crystal Glass Ornament — Engraved":86,
  "Pewter Snowflake Photo Ornament":66,
  "Classic Christmas Ball Ornament":99,
  "Personalized Sled Ornament":28,
  "Crystal Glass Ornament":332,
  "Custom Shaped Ornament":332,
  "Custom Cut Acrylic Ornament":86,
  "Gaming Mouse Pad":1,
  "Non-Slip Gaming Mouse Pad":99,
  "Desk Mat":1,
  "Stitched Edge Desk Mat":99,
  "LED Gaming Mouse Pad":90,
  "Two-Sided Ceramic Ornament":48,
};
export const SPECIALTY_SUPPLIER_CANDIDATES = SPECIALTY_CATALOG.map(style=>({
  title:style.title, category:style.category, blueprintId:style.blueprintId,
  providerId:PROVIDER_IDS[style.title]??0,
}));
