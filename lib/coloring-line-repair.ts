/**
 * Non-destructive, small-gap repair for NOVÉA's existing coloring illustrations.
 * Preserves the original artwork and overlays only a few missing outline pixels.
 * Large breaks must still be repaired in the source art; this is not a substitute
 * for reviewing each coloring picture.
 */
export function sealColoringLineGaps(original: HTMLImageElement, designId = ''): string | null {
  try {
    const sourceWidth = original.naturalWidth || original.width;
    const sourceHeight = original.naturalHeight || original.height;
    if (!sourceWidth || !sourceHeight || sourceWidth > 3000 || sourceHeight > 3000)
      return null;
    const scale = Math.min(1, 1200 / Math.max(sourceWidth, sourceHeight));
    const width = Math.round(sourceWidth * scale);
    const height = Math.round(sourceHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(original, 0, 0, width, height);
    const image = ctx.getImageData(0, 0, width, height);
    const pixels = image.data;
    const count = width * height;
    const dark = new Uint8Array(count);
    for (let p = 0; p < count; p++) {
      const j = p * 4;
      // Only monochrome dark ink counts as a barrier; don't invent colored art.
      dark[p] = pixels[j] < 145 && pixels[j + 1] < 145 && pixels[j + 2] < 145 ? 1 : 0;
    }
    // Larger freehand illustrations need a little more ink-gap closure.
    // Keep this small enough to preserve thin spaces between feathers, leaves,
    // waves, and other details instead of turning them into geometric blocks.
    const extraGapRepair = new Set([
      'owl-in-the-pines', 'lighthouse-by-the-sea', 'seaside-escape',
      'woodland-fox', 'cozy-cup-of-cocoa', 'midnight-celebration',
      'christmas-snowy-cabin', 'cheerful-snowman-new',
    ]);
    const radius = extraGapRepair.has(designId) ? 3 : 2;
    const horizontal = new Uint8Array(count);
    const dilated = new Uint8Array(count);
    const erodedX = new Uint8Array(count);
    const closed = new Uint8Array(count);
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        let present = 0;
        for (let dx = -radius; dx <= radius; dx++) {
          if (x + dx >= 0 && x + dx < width && dark[row + x + dx]) {
            present = 1; break;
          }
        }
        horizontal[row + x] = present;
      }
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      let present = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        if (y + dy >= 0 && y + dy < height && horizontal[(y + dy) * width + x]) {
          present = 1; break;
        }
      }
      dilated[y * width + x] = present;
    }
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        let solid = 1;
        for (let dx = -radius; dx <= radius; dx++) {
          if (x + dx < 0 || x + dx >= width || !dilated[row + x + dx]) {
            solid = 0; break;
          }
        }
        erodedX[row + x] = solid;
      }
    }
    let additions = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      let solid = 1;
      for (let dy = -radius; dy <= radius; dy++) {
        if (y + dy < 0 || y + dy >= height || !erodedX[(y + dy) * width + x]) {
          solid = 0; break;
        }
      }
      const p = y * width + x;
      closed[p] = solid;
      if (solid && !dark[p]) additions++;
    }
    // A large number of edits suggests colored/unsuitable source artwork:
    // leave it unchanged rather than replacing details with geometric ink.
    if (!additions || additions > count * .035) return null;
    for (let p = 0; p < count; p++) {
      if (!closed[p] || dark[p]) continue;
      const j = p * 4;
      pixels[j] = 22; pixels[j + 1] = 22; pixels[j + 2] = 22; pixels[j + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  } catch {
    return null; // A failed repair must never prevent coloring.
  }
}
