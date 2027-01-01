/** Owner 1/1: tidy names, groups and duplicates for her own designs in the editor's Ready designs. Display only. */
type Named = { id: string; title: string; designName?: string };
const PRODUCT = /,?\s*(?:cotton canvas|t-?shirt|tee|sweatshirt|hoodie|coffee mug|accent mug|mug|candle|tote bag|tote|sticker|tumbler|pillow|ornament)\b.*$/i;
/** Camera and file names ("20260827", "IMG", "340693D0 FC00…") are not design names. */
const junk = (t: string) => !t || /^(?:img|image|photo|dsc|pxl|screenshot|untitled|design)?[\s\d_-]*$/i.test(t) || /^[0-9a-f]{8}(?:[\s-][0-9a-f]{4,12})+$/i.test(t);
export function designLabel(d: Named): string {
  if (d.designName?.trim()) return d.designName.trim();
  const base = d.title.replace(/^NOVÉA Personalized\s+/i, "").replace(/\s+-\s+[0-9a-f]{8}-[0-9a-f-]{15,}$/i, "").replace(/\s+—\s+.*$/, "")
    .replace(/\s*\([^)]*\)/g, "").replace(/\s*\|.*$/, "").replace(/\s+(?:shirt\s+)?(?:for light shirts?|all plum)$/i, "").trim();
  const t = base.replace(PRODUCT, "").trim() || base;
  return junk(t) ? "Photo design" : t;
}
/** Of two entries with the same picture, the one whose name describes the picture, not a product. */
export function betterNamed<T extends Named>(a: T, b: T): T {
  const score = (d: T) => d.designName?.trim() ? 3 : junk(d.title.trim()) ? 0 : d.id.startsWith("lib-") ? 2 : 1;
  return score(b) > score(a) ? b : a;
}
const GROUPS: Array<[string, RegExp]> = [
  ["Valentine's & love", /valentin|heart|romance|\blove\b|roses?\b/i],
  ["Weddings & cards", /wedding|engage|postcard|greeting card|invitation/i],
  ["Family & baby", /\b(?:big (?:brother|sister)|brother|sister|baby|onesie|mom|dad|grand\w+)\b/i],
  ["Pets & animals", /\b(?:pets?|cats?|dogs?|paws?|leopard)\b/i],
];
export const DESIGN_GROUPS = [...GROUPS.map(([g]) => g), "More designs"];
export const designGroup = (d: Named) => GROUPS.find(([, re]) => re.test((d.designName ?? "") + " " + d.title))?.[0] ?? "More designs";

/** Same picture at two sizes? a and b are 24×24 RGBA thumbnails. */
export function samePicture(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (!a.length || a.length !== b.length) return false;
  let sum = 0, most = 0;
  for (let i = 0; i < a.length; i += 4) {
    let d = Math.abs(a[i + 3] - b[i + 3]);
    for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(a[i + k] * a[i + 3] - b[i + k] * b[i + 3]) / 255);
    sum += d; most = Math.max(most, d);
  }
  return sum / (a.length / 4) < 3 && most <= 18; // the same picture at two sizes measured 13 at most
}
