/**
 * Consistent, display-only framing for all NOVÉA Color a Design artwork.
 * Keep the original image files intact. The exact same normalized page is
 * used by Creative Studio thumbnails and the coloring editor.
 */
export const newerGalleryDesignIds = new Set([
  "butterfly-garden",
  "cheerful-snowman-new",
  "christmas-bells-and-blooms",
  "christmas-cottage-2026",
  "christmas-fireside-cat",
  "christmas-magic",
  "christmas-snowy-cabin",
  "christmas-tree-companions",
  "christmas-woodland-friends-2026",
  "cozy-cup-of-cocoa",
  "cozy-winter-cottage",
  "daisy-meadow",
  "holiday-ornaments",
  "lighthouse-by-the-sea",
  "midnight-celebration",
  "new-years-celebration-2026",
  "new-years-eve-fireworks-2026",
  "owl-in-the-pines",
  "seaside-escape",
  "woodland-fox",
]);

export const softEdgeDesignIds = new Set([
  "christmas-bells-and-blooms", "christmas-fireside-cat",
  "christmas-snowy-cabin", "christmas-tree-companions",
]);

/**
 * Detect the actual line art (rather than centering its white source page),
 * fit it in a consistent portrait canvas, and preserve generous clear margins.
 * Image data is processed locally in the visitor's browser.
 */
export function frameGalleryDesign(
  original: HTMLImageElement,
  id: string,
): string | null {
  if (!newerGalleryDesignIds.has(id)) return null;

  const width = original.naturalWidth;
  const height = original.naturalHeight;
  if (!width || !height || width > 3000 || height > 3000) return null;

  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  const sourceCtx = source.getContext("2d", { willReadFrequently: true });
  if (!sourceCtx) return null;
  sourceCtx.fillStyle = "#ffffff";
  sourceCtx.fillRect(0, 0, width, height);
  sourceCtx.drawImage(original, 0, 0, width, height);

  let left = width, top = height, right = -1, bottom = -1;
  const pixels = sourceCtx.getImageData(0, 0, width, height).data;
  // Source images are black lines on white. Ignore faint compression noise.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] < 70) continue;
      if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 165) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < left || bottom < top) return null;

  const artWidth = right - left + 1;
  const artHeight = bottom - top + 1;
  const out = document.createElement("canvas");
  out.width = 840;
  out.height = 1080;
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);

  // Fit both portrait and landscape motifs without stretching either one.
  // Keep every original motif fully visible in a single portrait safe area.
  // Margin is intentionally larger than the gallery thumbnail frame.
  const usableWidth = out.width * 0.79;
  const usableHeight = out.height * 0.78;
  const scale = Math.min(usableWidth / artWidth, usableHeight / artHeight);
  const offsetX = (out.width - artWidth * scale) / 2 - left * scale;
  const offsetY = (out.height - artHeight * scale) / 2 - top * scale;
  ctx.drawImage(source, offsetX, offsetY, width * scale, height * scale);

  // Feather only the actual source boundaries of four illustrations whose
  // outlines were truncated in the original, without cropping their subjects.
  if (softEdgeDesignIds.has(id)) {
    const edge = Math.max(10, Math.min(28, Math.round(18 * scale)));
    const sx = offsetX, sy = offsetY;
    const sw = width * scale, sh = height * scale;
    ctx.save();
    const fade = (x: number, y: number, w: number, h: number,
      vertical: boolean, reversed: boolean) => {
      const gradient = vertical
        ? ctx.createLinearGradient(0, y, 0, y + h)
        : ctx.createLinearGradient(x, 0, x + w, 0);
      gradient.addColorStop(0, reversed ? "rgba(255,255,255,0)" : "#ffffff");
      gradient.addColorStop(1, reversed ? "#ffffff" : "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, w, h);
    };
    fade(sx, sy, edge, sh, false, false);
    fade(sx + sw - edge, sy, edge, sh, false, true);
    fade(sx, sy, sw, edge, true, false);
    fade(sx, sy + sh - edge, sw, edge, true, true);
    ctx.restore();
  }

  try {
    return out.toDataURL("image/png");
  } catch {
    return null;
  }
}
