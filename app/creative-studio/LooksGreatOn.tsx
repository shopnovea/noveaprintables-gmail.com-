"use client";
/** "Looks great on…" (owner 12/22): right after coloring, show the picture on
 * a few gifts so the next step is one tap. Drawings are simple illustrations;
 * the real product preview comes in the product tool. */
import type { ColorResult } from "./ColorPicture";

const plum = "#652C46";
type Pick = { key: string; label: string; search: string };
export const LOOKS_GREAT_ON: Pick[] = [
  { key: "mug", label: "Mug", search: "mug" },
  { key: "tote", label: "Tote bag", search: "tote" },
  { key: "tee", label: "T-shirt", search: "t-shirt" }, // drawn navy so See-through vs White shows
  { key: "ornament", label: "Ornament", search: "ornament" },
];

function Mock({ kind, src }: { kind: string; src: string }) {
  // viewBox 200x200; each shape + where the picture sits on it.
  const art = (x: number, y: number, w: number, h: number, clip?: string, fill = false) =>
    <image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio={fill ? "xMidYMid slice" : "xMidYMid meet"} clipPath={clip} />;
  if (kind === "mug") return <svg viewBox="0 0 200 200" aria-hidden="true">
    <path d="M146 72c26 0 30 46 2 48" fill="none" stroke="#d9d2d5" strokeWidth="12" />
    <rect x="44" y="50" width="104" height="112" rx="8" fill="#fff" stroke="#d9d2d5" strokeWidth="2" />
    <ellipse cx="96" cy="50" rx="52" ry="7" fill="#efeaec" stroke="#d9d2d5" strokeWidth="2" />
    {art(58, 66, 76, 84)}</svg>;
  if (kind === "tote") return <svg viewBox="0 0 200 200" aria-hidden="true">
    <path d="M72 62V44a28 28 0 0 1 56 0v18" fill="none" stroke="#c9b99c" strokeWidth="7" />
    <rect x="40" y="60" width="120" height="124" rx="4" fill="#efe6d3" stroke="#d8cbb0" strokeWidth="2" />
    {art(56, 76, 88, 92)}</svg>;
  if (kind === "tee") return <svg viewBox="0 0 200 200" aria-hidden="true">
    <path d="M70 26l-44 22 14 32 18-8v104h84V72l18 8 14-32-44-22c-4 14-16 20-30 20s-26-6-30-20z" fill="#2E3A59" stroke="#232c45" strokeWidth="2" strokeLinejoin="round" />
    {art(72, 60, 56, 70)}</svg>;
  return <svg viewBox="0 0 200 200" aria-hidden="true">
    <defs><clipPath id="orn"><circle cx="100" cy="112" r="58" /></clipPath></defs>
    <path d="M100 22v20" stroke="#c9a65a" strokeWidth="3" /><rect x="88" y="40" width="24" height="14" rx="3" fill="#c9a65a" />
    <circle cx="100" cy="112" r="62" fill="#fff" stroke="#d9d2d5" strokeWidth="2" />
    {/* Owner 12/22: picture fills the whole ornament, no border. */}
    {art(42, 54, 116, 116, "url(#orn)", true)}
    <circle cx="100" cy="112" r="58" fill="none" stroke="#d9d2d5" strokeWidth="2" /></svg>;
}

export default function LooksGreatOn({ result, onPick, onAll, onBack, onQuick }: {
  result: ColorResult; onPick: (search: string) => void; onAll: () => void; onBack: () => void;
  /** Owner 12/29 (option A): straight to the product with the picture on it, at the add-to-cart step. */
  onQuick?: (search: string) => void;
}) {
  return <div role="dialog" aria-modal="true" aria-label="Pick a gift for your picture"
    style={{ position: "fixed", inset: 0, zIndex: 1100, background: "rgba(43,29,35,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 14, fontFamily: "Arial, sans-serif" }}>
    <div style={{ background: "#fff", borderRadius: 18, width: "min(760px,100%)", maxHeight: "94vh", overflow: "auto", padding: "20px 18px 18px", color: "#2B1D23" }}>
      <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 4px", fontSize: 26, textAlign: "center" }}>Looks great on…</h2>
      <p style={{ margin: "0 0 16px", textAlign: "center", fontSize: 15 }}>Pick a size and add it to your cart, or tap More choices for other styles. Your colors come with you.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
        {LOOKS_GREAT_ON.map(p => <div key={p.key}
          style={{ border: "1px solid #EADDE3", borderRadius: 14, background: "#FAF6F8", padding: "10px 10px 12px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          <button type="button" onClick={() => onPick(p.search)} aria-label={"Customize a " + p.label}
            style={{ border: 0, background: "none", padding: 0, width: "100%", cursor: "pointer" }}>
            <span style={{ width: "100%", aspectRatio: "1/1", display: "block" }}><Mock kind={p.key} src={result.src} /></span></button>
          <b style={{ fontSize: 16 }}>{p.label}</b>
          {onQuick && <button type="button" onClick={() => onQuick(p.search)}
            style={{ background: plum, color: "#fff", border: 0, borderRadius: 18, padding: "8px 14px", fontWeight: 700, fontSize: 14, cursor: "pointer", width: "100%" }}>🛒 Pick size &amp; add to cart</button>}
          <button type="button" onClick={() => onPick(p.search)}
            style={{ background: "#fff", color: plum, border: `1px solid ${plum}`, borderRadius: 18, padding: "7px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer", width: "100%" }}>More choices</button>
        </div>)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 16 }}>
        <button type="button" onClick={onAll} style={{ background: "#fff", color: plum, border: `2px solid ${plum}`, borderRadius: 22, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }}>See all gifts</button>
        <button type="button" onClick={onBack} style={{ background: "none", color: plum, border: 0, textDecoration: "underline", fontWeight: 700, cursor: "pointer", padding: "10px 6px" }}>Keep coloring</button>
      </div>
      <p style={{ margin: "12px 0 0", fontSize: 12, color: "#604f55", textAlign: "center" }}>Pictures are a quick sketch. You&apos;ll see a real preview before you buy.</p>
    </div>
  </div>;
}
