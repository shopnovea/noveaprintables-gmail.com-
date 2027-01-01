/** Ready designs the owner pulled in from her saved Printify products (owner 12/27).
 * Stored as public files: novea-option-photos/ready-designs/index.json plus pictures. */
export type PulledDesign = {
  /** Owner's name for the design itself (shown in "More designs"). */
  designName?: string;
  /** Opens as this personalizable ready design instead of the flat picture. */
  readyId?: string;
  id: string;            // Printify product id
  title: string;
  design: string;        // public picture of the design (see-through PNG when Printify has one)
  aspect: number;        // width / height of the design
  designHash?: string;   // same picture on several products = same hash
  mockups: string[];     // public product photos (first one is the main photo)
  variantId?: number;    // first option of that product, for the shop link
  blueprintId?: number;
  showInShop: boolean;
  /** Owner 1/1: false = kept on her site and pages, but not offered in the Ready designs picker. */
  inReady?: boolean;
  added: string;
  /** Owner 12/30: where she placed the design in Printify (center 0-1, scale = share of the
   *  print area's width, angle in degrees), so it opens in the same spot (her mug's heart by the handle). */
  place?: { x: number; y: number; scale: number; angle: number };
  /** Owner 12/31: words she typed with Printify's text tool, so they come over as editable text. */
  texts?: { text: string; x: number; y: number; scale: number; angle: number; font?: string; color?: string }[];
};
export const READY_FOLDER = "ready-designs";
export function readyIndexUrl(): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base}/storage/v1/object/public/novea-option-photos/${READY_FOLDER}/index.json` : "";
}
export async function loadPulledDesigns(): Promise<PulledDesign[]> {
  const url = readyIndexUrl();
  if (!url) return [];
  try {
    const r = await fetch(url + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" });
    if (!r.ok) return [];
    const list = await r.json();
    return Array.isArray(list) ? list.filter((d): d is PulledDesign =>
      d && typeof d.id === "string" && typeof d.title === "string" && typeof d.design === "string" &&
      (d.design === "" || /^https:\/\//.test(d.design)) && Number.isFinite(d.aspect) && d.aspect > 0 && Array.isArray(d.mockups)) : [];
  } catch { return []; }
}
