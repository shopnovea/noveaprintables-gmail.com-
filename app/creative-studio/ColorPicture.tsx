"use client";
/**
 * NOVÉA coloring window (owner, 12/21: one simple tool everywhere instead of
 * the old Creative Studio editor). Used by the coloring gallery and the
 * product tool. The line art always sits ON TOP of the color layer, so fill
 * and brush never cover the black outlines and color reaches every line.
 */
import { useCallback, useEffect, useRef, useState } from "react";

const plum = "#652C46";
export const PALETTE = ["#000000", "#FFFFFF", "#652C46", "#E8A0B4", "#E53935", "#FB8C00", "#FDD835", "#8BC34A",
  "#43A047", "#00897B", "#B9D3E3", "#1E88E5", "#5E35B1", "#C3A6D6", "#795548", "#E5DED9"];
const COLOR_NAMES: Record<string, string> = { "#000000": "Black", "#FFFFFF": "White", "#652C46": "NOVÉA plum", "#E8A0B4": "Pink",
  "#E53935": "Red", "#FB8C00": "Orange", "#FDD835": "Yellow", "#8BC34A": "Light green", "#43A047": "Green", "#00897B": "Teal",
  "#B9D3E3": "Light blue", "#1E88E5": "Blue", "#5E35B1": "Purple", "#C3A6D6": "Lavender", "#795548": "Brown", "#E5DED9": "Warm gray" };
const SIZES: Array<[number, string, number]> = [[10, "S", 6], [24, "M", 10], [48, "L", 15], [90, "XL", 20]];
const MAX_SIDE = 1500;

export type ColorResult = { src: string; width: number; height: number; colorLayer: string; clearSrc: string; blankWhite: boolean };

/** Picture-inside blank spots → white; outside the picture stays clear.
 * "Outside" = blank pixels connected to the page edge in the line art. */
function whiteInside(g: CanvasRenderingContext2D, ink: Uint8Array, W: number, H: number) {
  const outside = new Uint8Array(W * H), q = new Int32Array(W * H); let b = 0, f = 0;
  const push = (p: number) => { if (!outside[p] && !ink[p]) { outside[p] = 1; q[b++] = p; } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (f < b) { const p = q[f++], x = p % W; if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (p >= W) push(p - W); if (p < (H - 1) * W) push(p + W); }
  const id = g.getImageData(0, 0, W, H), d = id.data;
  for (let p = 0; p < W * H; p++) if (!outside[p] && d[p * 4 + 3] < 255) {
    const a = d[p * 4 + 3] / 255; d[p * 4] = Math.round(d[p * 4] * a + 255 * (1 - a)); d[p * 4 + 1] = Math.round(d[p * 4 + 1] * a + 255 * (1 - a));
    d[p * 4 + 2] = Math.round(d[p * 4 + 2] * a + 255 * (1 - a)); d[p * 4 + 3] = 255; }
  g.putImageData(id, 0, 0);
}
function inkMap(img: HTMLImageElement, W: number, H: number) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++) m[p] = Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) < 195 ? 1 : 0;
  return m;
}
/** Product tool: switch a colored picture's blank spots to white (or back). */
export async function blankSpotsWhite(clearSrc: string, lineArt: string): Promise<string> {
  const [pic, art] = await Promise.all([loadImage(clearSrc), loadImage(lineArt)]);
  const W = pic.naturalWidth, H = pic.naturalHeight;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(pic, 0, 0);
  whiteInside(g, inkMap(art, W, H), W, H);
  g.drawImage(art, 0, 0, W, H);
  return c.toDataURL("image/png");
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => resolve(img); img.onerror = () => reject(new Error("Couldn't load the picture."));
    img.src = src;
  });
}

/** Flood fill on the color layer, bounded by the line art. Tries small
 * invisible barriers when an outline has a gap, fills tiny sketch pockets,
 * then reaches 2px under the outlines so no white rim is left. */
function fillRegion(ink: Uint8Array, W: number, H: number, start: number): Uint8Array | "outline" | "open" {
  const total = W * H;
  if (ink[start]) return "outline";
  const run = (wall: Uint8Array) => {
    const seen = new Uint8Array(total), q = new Int32Array(total); let f = 0, b = 0, edge = false;
    if (wall[start]) return { seen, n: 0, edge: false };
    seen[start] = 1; q[b++] = start;
    while (f < b) {
      const p = q[f++], x = p % W, y = (p - x) / W;
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) edge = true;
      if (x > 0 && !seen[p - 1] && !wall[p - 1]) { seen[p - 1] = 1; q[b++] = p - 1; }
      if (x < W - 1 && !seen[p + 1] && !wall[p + 1]) { seen[p + 1] = 1; q[b++] = p + 1; }
      if (p >= W && !seen[p - W] && !wall[p - W]) { seen[p - W] = 1; q[b++] = p - W; }
      if (p < total - W && !seen[p + W] && !wall[p + W]) { seen[p + W] = 1; q[b++] = p + W; }
    }
    return { seen, n: b, edge };
  };
  let r = run(ink), radius = 0;
  // A spot that floods the page background (or most of the page) may be a
  // small shape with a gap in its outline (a roof, a leaf): try small
  // invisible walls, and keep the result only if it's a small, closed shape.
  // Otherwise it really is the background, so the background gets the color.
  if (r.n > total * .18 || r.edge) {
    for (const rad of [2, 4, 6, 9, 12]) {
      const h = new Uint8Array(total), v = new Uint8Array(total);
      for (let y = 0; y < H; y++) { let last = -1e9; const row = y * W;
        for (let x = 0; x < W; x++) { if (ink[row + x]) last = x; if (x - last <= rad) h[row + x] = 1; }
        last = 1e9; for (let x = W - 1; x >= 0; x--) { if (ink[row + x]) last = x; if (last - x <= rad) h[row + x] = 1; } }
      for (let x = 0; x < W; x++) { let last = -1e9;
        for (let y = 0; y < H; y++) { if (h[y * W + x]) last = y; if (y - last <= rad) v[y * W + x] = 1; }
        last = 1e9; for (let y = H - 1; y >= 0; y--) { if (h[y * W + x]) last = y; if (last - y <= rad) v[y * W + x] = 1; } }
      if (v[start]) continue;
      const t = run(v);
      if (t.n > 0 && t.n <= total * .06 && !t.edge) { r = t; radius = rad; break; }
    }
  }
  const mask = r.seen;
  // Grow back out to the real outline where the invisible wall held it off.
  if (radius) {
    let ring: number[] = []; for (let p = 0; p < total; p++) if (mask[p]) ring.push(p);
    for (let d = 0; d < radius + 1 && ring.length; d++) { const next: number[] = [];
      for (const p of ring) { const x = p % W;
        for (const m of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < total - W ? p + W : -1])
          if (m >= 0 && !mask[m] && !ink[m]) { mask[m] = 1; next.push(m); } }
      ring = next; }
  }
  // Tiny pockets walled off by thin inner strokes get the same color.
  const filled = mask, cap = Math.min(total * .0012, r.n * .5);
  let ring: number[] = []; for (let p = 0; p < total; p++) if (filled[p]) ring.push(p);
  const step = new Uint8Array(total), seeds: number[] = [];
  for (let d = 1; d <= 4 && ring.length; d++) { const next: number[] = [];
    for (const p of ring) { const x = p % W;
      for (const m of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < total - W ? p + W : -1]) {
        if (m < 0 || filled[m] || step[m]) continue; step[m] = d; if (ink[m]) next.push(m); else seeds.push(m); } }
    ring = next; }
  const tried = new Uint8Array(total);
  for (const s of seeds) { if (tried[s] || filled[s]) continue;
    const pocket = [s]; tried[s] = 1; let ok = true;
    for (let i = 0; i < pocket.length && ok; i++) { const p = pocket[i], x = p % W;
      if (x < 1 || x >= W - 1 || p < W || p >= total - W) { ok = false; break; }
      for (const m of [p - 1, p + 1, p - W, p + W]) { if (tried[m] || filled[m] || ink[m]) continue; tried[m] = 1; pocket.push(m); if (pocket.length > cap) { ok = false; break; } } }
    if (ok) for (const p of pocket) filled[p] = 1; }
  // Reach 2px under the outline (hidden by the line art) so no white rim shows.
  const out = new Uint8Array(filled);
  for (let p = 0; p < total; p++) if (filled[p]) { const x = p % W;
    for (const m of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < total - W ? p + W : -1, x > 1 ? p - 2 : -1, x < W - 2 ? p + 2 : -1, p >= 2 * W ? p - 2 * W : -1, p < total - 2 * W ? p + 2 * W : -1])
      if (m >= 0 && ink[m]) out[m] = 1; }
  return out;
}

export default function ColorPicture({ lineArt, startLayer, title, onDone, onClose, doneLabel = "Done", extra, darkProduct = false, startWhite }: {
  lineArt: string; startLayer?: string; title?: string; darkProduct?: boolean; startWhite?: boolean;
  onDone: (r: ColorResult) => void | Promise<void>; onClose: () => void; doneLabel?: string;
  extra?: (render: () => Promise<ColorResult>) => React.ReactNode;
}) {
  const colorCanvas = useRef<HTMLCanvasElement>(null);
  const lineImg = useRef<HTMLImageElement | null>(null);
  const ink = useRef<Uint8Array | null>(null);
  const [size, setSize] = useState<{ W: number; H: number } | null>(null);
  const [tool, setTool] = useState<"fill" | "brush" | "eraser">("fill");
  const [color, setColor] = useState("#E53935");
  const [brush, setBrush] = useState(24);
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  // Blank spots inside the picture: see-through (product shows) or white
  // (owner, 12/21: dark shirts). Outside the picture always stays see-through.
  const [blankWhite, setBlankWhite] = useState(startWhite ?? darkProduct);
  const past = useRef<ImageData[]>([]), future = useRef<ImageData[]>([]);
  const [, bump] = useState(0);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  // Owner 12/25: the brush stays inside the area where a stroke starts (on by default).
  const [inside, setInside] = useState(true);
  const strokeMask = useRef<Uint8Array | null>(null);
  const strokeTemp = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const img = await loadImage(lineArt); if (!alive) return;
        lineImg.current = img;
        const s = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        const W = Math.round(img.naturalWidth * s), H = Math.round(img.naturalHeight * s);
        // Outline map: the art drawn on white; dark pixels are lines.
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H);
        for (let p = 0; p < W * H; p++) m[p] = Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) < 195 ? 1 : 0;
        ink.current = m;
        setSize({ W, H });
      } catch (e) { setMsg(e instanceof Error ? e.message : "Couldn't load the picture."); }
    })();
    return () => { alive = false; };
  }, [lineArt, startLayer]);

  // Earlier coloring (reopened from the product tool) goes onto the color layer
  // once the canvas exists.
  const startDrawn = useRef(false);
  useEffect(() => {
    if (!size || !startLayer || startDrawn.current) return;
    const cv = colorCanvas.current; if (!cv) return;
    startDrawn.current = true;
    loadImage(startLayer).then(L => cv.getContext("2d")!.drawImage(L, 0, 0, size.W, size.H)).catch(() => { /* start blank */ });
  }, [size, startLayer]);
  const ctx = () => colorCanvas.current?.getContext("2d", { willReadFrequently: true }) ?? null;
  const save = () => { const c = ctx(); if (!c || !size) return; past.current = [...past.current.slice(-19), c.getImageData(0, 0, size.W, size.H)]; future.current = []; bump(v => v + 1); };
  const undo = () => { const c = ctx(); if (!c || !size || !past.current.length) return; future.current.push(c.getImageData(0, 0, size.W, size.H)); c.putImageData(past.current.pop()!, 0, 0); bump(v => v + 1); };
  const redo = () => { const c = ctx(); if (!c || !size || !future.current.length) return; past.current.push(c.getImageData(0, 0, size.W, size.H)); c.putImageData(future.current.pop()!, 0, 0); bump(v => v + 1); };
  const at = (e: React.PointerEvent) => { const r = colorCanvas.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) * size!.W / r.width, y: (e.clientY - r.top) * size!.H / r.height }; };

  function fill(x: number, y: number) {
    const c = ctx(); if (!c || !size || !ink.current) return;
    const { W, H } = size, start = Math.floor(y) * W + Math.floor(x);
    const res = fillRegion(ink.current, W, H, start);
    if (res === "outline") { setMsg("Tap inside an area, not on its black outline."); return; }
    if (res === "open") { setMsg("This spot has a gap in its outline. Try the Brush here."); return; }
    save(); setMsg("");
    const img = c.getImageData(0, 0, W, H), d = img.data;
    const rgb = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
    for (let p = 0; p < W * H; p++) if (res[p]) { d[p * 4] = rgb[0]; d[p * 4 + 1] = rgb[1]; d[p * 4 + 2] = rgb[2]; d[p * 4 + 3] = 255; }
    c.putImageData(img, 0, 0);
  }
  function stroke(a: { x: number; y: number }, b: { x: number; y: number }) {
    const c = ctx(); if (!c || !size) return;
    const mask = strokeMask.current;
    if (mask && tool === "brush") {
      // Paint the segment on a scratch canvas, then copy only pixels inside the area.
      const { W, H } = size, lw = brush * W / 1000;
      if (!strokeTemp.current) { strokeTemp.current = document.createElement("canvas"); }
      const t = strokeTemp.current; if (t.width !== W || t.height !== H) { t.width = W; t.height = H; }
      const tg = t.getContext("2d", { willReadFrequently: true })!;
      const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x) - lw)), y0 = Math.max(0, Math.floor(Math.min(a.y, b.y) - lw));
      const x1 = Math.min(W, Math.ceil(Math.max(a.x, b.x) + lw)), y1 = Math.min(H, Math.ceil(Math.max(a.y, b.y) + lw));
      const bw = x1 - x0, bh = y1 - y0; if (bw <= 0 || bh <= 0) return;
      tg.clearRect(x0, y0, bw, bh);
      tg.save(); tg.lineCap = "round"; tg.lineJoin = "round"; tg.lineWidth = lw; tg.strokeStyle = "#000";
      tg.beginPath(); tg.moveTo(a.x, a.y); tg.lineTo(b.x + .01, b.y); tg.stroke(); tg.restore();
      const sd = tg.getImageData(x0, y0, bw, bh).data, img = c.getImageData(x0, y0, bw, bh), d = img.data;
      const rgb = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
      for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
        const i = (yy * bw + xx) * 4; if (sd[i + 3] < 40 || !mask[(y0 + yy) * W + x0 + xx]) continue;
        d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
      }
      c.putImageData(img, x0, y0);
      return;
    }
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = brush * size.W / 1000;
    c.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    c.strokeStyle = color; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + .01, b.y); c.stroke(); c.restore();
  }
  const down = (e: React.PointerEvent) => {
    if (!size) return; const p = at(e);
    if (tool === "fill") { fill(p.x, p.y); return; }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    strokeMask.current = null;
    if (tool === "brush" && inside && ink.current) {
      const W = size.W, H = size.H, m = ink.current;
      let start = Math.floor(p.y) * W + Math.floor(p.x);
      // Started on a black line: use the nearest area next to it (owner 12/25:
      // strokes that began on a line used to paint everywhere).
      if (m[start]) {
        const cx = Math.floor(p.x), cy = Math.floor(p.y); let best = -1, bestD = 1e9;
        const R = Math.max(6, Math.round(W / 60));
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const q = y * W + x, d = dx * dx + dy * dy; if (!m[q] && d < bestD) { bestD = d; best = q; } }
        if (best >= 0) start = best;
      }
      const res = fillRegion(m, W, H, start);
      if (res !== "outline" && res !== "open") strokeMask.current = res;
    }
    save(); drawing.current = p; stroke(p, p);
  };
  const move = (e: React.PointerEvent) => { if (!drawing.current || tool === "fill") return; const p = at(e); stroke(drawing.current, p); drawing.current = p; };
  const up = () => { drawing.current = null; strokeMask.current = null; };

  const render = useCallback(async (): Promise<ColorResult> => {
    const cv = colorCanvas.current, img = lineImg.current; if (!cv || !img || !size) throw new Error("Not ready");
    const clear = document.createElement("canvas"); clear.width = size.W; clear.height = size.H;
    const cg = clear.getContext("2d")!; cg.drawImage(cv, 0, 0); cg.drawImage(img, 0, 0, size.W, size.H);
    const out = document.createElement("canvas"); out.width = size.W; out.height = size.H;
    const g = out.getContext("2d", { willReadFrequently: true })!; g.drawImage(cv, 0, 0);
    if (blankWhite && ink.current) whiteInside(g, ink.current, size.W, size.H);
    g.drawImage(img, 0, 0, size.W, size.H);
    const clearSrc = clear.toDataURL("image/png");
    return { src: blankWhite ? out.toDataURL("image/png") : clearSrc, width: size.W, height: size.H, colorLayer: cv.toDataURL("image/png"), clearSrc, blankWhite };
  }, [size, blankWhite]);

  async function done() { setBusy(true); try { await onDone(await render()); } catch (e) { setMsg(e instanceof Error ? e.message : "Something went wrong."); } finally { setBusy(false); } }

  // Keyboard: Ctrl/⌘+Z undo, Ctrl+Y / ⇧⌘Z redo, Esc closes.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  const pill = (on: boolean): React.CSSProperties => ({ border: "none", borderRadius: 20, padding: "9px 14px", fontWeight: 700, fontSize: 14, cursor: "pointer",
    minHeight: 40, background: on ? plum : "#EFE7EA", color: on ? "#fff" : plum });
  const name = COLOR_NAMES[color] ?? color;
  return <div role="dialog" aria-modal="true" aria-label={title ? "Color " + title : "Color your picture"}
    style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#F6F1F3", display: "flex", flexDirection: "column", fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <header style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "#fff", borderBottom: "1px solid #E7DCE1", flexWrap: "wrap" }}>
      <button type="button" onClick={onClose} style={{ ...pill(false), background: "#fff", border: `1px solid ${plum}` }}>← Back</button>
      <strong style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 19, flex: "1 1 auto" }}>{title ?? "Color your picture"}</strong>
      <button type="button" onClick={undo} disabled={!past.current.length} style={{ ...pill(false), opacity: past.current.length ? 1 : .45 }}>↶ Undo</button>
      <button type="button" onClick={redo} disabled={!future.current.length} style={{ ...pill(false), opacity: future.current.length ? 1 : .45 }}>↷ Redo</button>
      {extra?.(render)}
      <button type="button" onClick={done} disabled={busy || !size} style={{ ...pill(true), background: "#477D6A", padding: "9px 18px" }}>{busy ? "Saving…" : doneLabel}</button>
    </header>
    <div style={{ flex: "1 1 auto", minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 10 }}>
      {!size && !msg && <p role="status">Loading your picture…</p>}
      {size && <div style={{ position: "relative", height: "100%", maxWidth: "100%", aspectRatio: `${size.W} / ${size.H}`, background: "#fff",
        boxShadow: "0 2px 14px #0002", borderRadius: 6, touchAction: "none" }}>
        <canvas ref={colorCanvas} width={size.W} height={size.H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", cursor: tool === "fill" ? "pointer" : "crosshair", touchAction: "none" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={lineArt} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />
      </div>}
    </div>
    <footer style={{ background: "#fff", borderTop: "1px solid #E7DCE1", padding: "10px 12px 14px", display: "flex", flexDirection: "column", gap: 9, alignItems: "center" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", alignItems: "center" }}>
        {(["fill", "brush", "eraser"] as const).map(t => <button key={t} type="button" aria-pressed={tool === t} onClick={() => { setTool(t); setMsg(""); }} style={pill(tool === t)}>
          {t === "fill" ? "🪣 Fill" : t === "brush" ? "🖌️ Brush" : "🧽 Eraser"}</button>)}
        {tool !== "fill" && <span role="group" aria-label="Brush size" style={{ display: "inline-flex", gap: 4, alignItems: "center", marginLeft: 4 }}>
          {SIZES.map(([v, l, d]) => <button key={v} type="button" aria-label={"Size " + l} aria-pressed={brush === v} onClick={() => setBrush(v)}
            style={{ width: 38, height: 38, borderRadius: "50%", border: brush === v ? `2px solid ${plum}` : "1px solid #c9bfc4", background: brush === v ? "#FBF4F7" : "#fff",
              display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, cursor: "pointer" }}>
            <span style={{ width: d, height: d, borderRadius: "50%", background: tool === "eraser" ? "#bbb" : color }} /></button>)}
        </span>}
        {tool === "brush" && <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 700, color: plum, marginLeft: 6, cursor: "pointer" }}>
          <input type="checkbox" checked={inside} onChange={e => setInside(e.target.checked)} style={{ width: 20, height: 20 }} />Stay inside the lines</label>}
      </div>
      <div role="group" aria-label="Blank spots" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", justifyContent: "center", fontSize: 13 }}>
        <span style={{ fontWeight: 700, color: plum }}>Spots I don&apos;t color:</span>
        {([[false, "See-through"], [true, "White"]] as Array<[boolean, string]>).map(([v, l]) =>
          <button key={l} type="button" aria-pressed={blankWhite === v} onClick={() => setBlankWhite(v)}
            style={{ ...pill(blankWhite === v), minHeight: 32, padding: "5px 12px", fontSize: 13 }}>{l}</button>)}
        {darkProduct && <span style={{ color: "#5E4B52" }}>Tip: on dark products, White looks best.</span>}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", maxWidth: 760 }}>
        {PALETTE.map(p => <button key={p} type="button" title={COLOR_NAMES[p]} aria-label={"Color " + COLOR_NAMES[p]} aria-pressed={color === p}
          onClick={() => { setColor(p); setMsg(""); if (tool === "eraser") setTool("fill"); }}
          style={{ width: 34, height: 34, borderRadius: "50%", background: p, cursor: "pointer", border: color === p ? `3px solid ${plum}` : "1px solid #b9adb3",
            boxShadow: color === p ? "0 0 0 2px #fff inset" : undefined }} />)}
        <label title="More colors" style={{ width: 34, height: 34, borderRadius: "50%", cursor: "pointer", position: "relative", overflow: "hidden",
          background: "conic-gradient(#e53935,#fdd835,#43a047,#1e88e5,#5e35b1,#e53935)", border: "1px solid #b9adb3" }}>
          <input type="color" aria-label="More colors" value={color} onChange={e => { setColor(e.target.value.toUpperCase()); if (tool === "eraser") setTool("fill"); }}
            style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", cursor: "pointer" }} />
        </label>
      </div>
      <p role="status" style={{ margin: 0, fontSize: 13, minHeight: 16, color: msg ? "#8a1f3d" : "#5E4B52", fontWeight: msg ? 700 : 400 }}>
        {msg || (tool === "fill" ? `${name}: tap an area to fill it.` : tool === "brush" ? (inside ? `${name}: draw. Color stays inside the area where you start.` : `${name}: draw anywhere. The black lines stay on top.`) : "Eraser: rub out color.")}</p>
    </footer>
  </div>;
}
