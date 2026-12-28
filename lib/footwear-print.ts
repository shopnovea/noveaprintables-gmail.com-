/** Owner 12/27 "Fix all the shoes": shoes have one print spot per shoe (left/right).
 * The design goes on BOTH shoes, and on slides it is turned so it reads the
 * right way up for the wearer (Printify's strap template is flipped). */
export const FOOTWEAR = /\b(sneakers?|shoes?|slides?|sandals?|flip[ -]?flops?|clogs?|slippers?|boots?|high[ -]?tops?|loafers?)\b/i;

export function footwearPlacement(title: string, allPositions: string[], chosen: string): { positions: string[]; angle: number } | null {
  if (!FOOTWEAR.test(title)) return null;
  // Strap footwear (slides, sandals): Printify's strap template is upside down for the wearer.
  const angle = /\b(slides?|sandals?)\b/i.test(title) ? 180 : 0;
  if (!/left|right/.test(chosen)) return angle ? { positions: [chosen], angle } : null;
  const mirror = chosen.replace(/left/g, "\u0000").replace(/right/g, "left").replace(/\u0000/g, "right");
  const positions = allPositions.includes(mirror) && mirror !== chosen ? [chosen, mirror] : [chosen];
  return { positions, angle };
}
