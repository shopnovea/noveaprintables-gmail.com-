"use client";
/** Color a NOVÉA page online (owner, 12/21: replaces the old Creative Studio
 * editor for coloring). Done → pick a product, with the colored picture. */
import { useEffect, useState } from "react";
import ColorPicture, { type ColorResult } from "../ColorPicture";
import LooksGreatOn from "../LooksGreatOn";
import { coloringDesign, artCredit } from "../../../lib/coloring-designs";
import { saveColoring, loadColoring } from "../../../lib/coloring-progress";
import { supabase } from "../../../lib/supabase";

/** Owner 12/29: signed-in shoppers also get their coloring in My Designs. */
const ACCOUNT_ROW = "novea-coloring-row-";
async function thumbOf(src: string) {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement("canvas"); c.width = 360; c.height = Math.max(1, Math.round(360 * img.height / img.width));
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .8);
}
async function saveToAccount(id: string, title: string, r: ColorResult): Promise<"saved" | "signed-out" | "failed"> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return "signed-out";
    const design_data = { version: 1, format: "coloring", design: id, layer: r.colorLayer, white: r.blankWhite, thumbnail: await thumbOf(r.src) };
    if (new Blob([JSON.stringify(design_data)]).size > 8 * 1024 * 1024) return "failed";
    const now = new Date().toISOString();
    const known = localStorage.getItem(ACCOUNT_ROW + id);
    if (known) {
      const { data, error } = await supabase.from("saved_designs").update({ design_data, updated_at: now })
        .eq("id", known).eq("user_id", session.user.id).select("id");
      if (!error && data?.length) return "saved";
    }
    const { data, error } = await supabase.from("saved_designs")
      .insert({ title: title + " (coloring)", design_data, updated_at: now, user_id: session.user.id, product_type: "coloring" })
      .select("id").single();
    if (error || !data) return "failed";
    try { localStorage.setItem(ACCOUNT_ROW + id, String(data.id)); } catch { /* ignore */ }
    return "saved";
  } catch { return "failed"; }
}
async function loadFromAccount(rowId: string, id: string): Promise<{ layer: string; white: boolean } | null> {
  try {
    const { data } = await supabase.from("saved_designs").select("design_data").eq("id", rowId).single();
    const d = data?.design_data as { format?: string; design?: string; layer?: string; white?: boolean } | undefined;
    if (d?.format !== "coloring" || d.design !== id || typeof d.layer !== "string" || !d.layer.startsWith("data:image/")) return null;
    try { localStorage.setItem(ACCOUNT_ROW + id, rowId); } catch { /* ignore */ }
    return { layer: d.layer, white: d.white === true };
  } catch { return null; }
}

const HANDOFF = "novea-studio-product-handoff-v1";
const HANDOFF_COLORING = "novea-studio-coloring-handoff-v1";

export default function ColorPage() {
  const [id, setId] = useState<string | null>(null);
  const [picked, setPicked] = useState<ColorResult | null>(null);
  // Owner 12/29: "there should be a save button… the coloring was gone".
  const [saved, setSaved] = useState<{ layer?: string; white?: boolean } | null>(null);
  const [saveNote, setSaveNote] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search), key = q.get("design") || "", row = q.get("saved") || "";
    void (async () => {
      const fromAccount = key && /^[0-9a-f-]{36}$/i.test(row) ? await loadFromAccount(row, key) : null;
      const p = fromAccount ?? (key ? await loadColoring(key) : null);
      setSaved(p ? { layer: p.layer, white: p.white } : {}); setId(key);
    })();
  }, []);
  if (id === null || saved === null) return null;
  const d = coloringDesign(id);
  if (!d) return <main style={{ maxWidth: 600, margin: "40px auto", textAlign: "center", fontFamily: "Arial, sans-serif" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>Pick a picture to color</h1>
    <p><a href="/creative-studio/gallery" style={{ color: "#652C46", fontWeight: 700 }}>Open the coloring gallery →</a></p></main>;

  // Owner 12/22: show "Looks great on…" first; the handoff happens on a pick.
  async function keep(r: ColorResult) { return saveColoring(id as string, r.colorLayer, r.blankWhite); }
  async function saveNow(render: () => Promise<ColorResult>) {
    setSaveNote("Saving…");
    const r = await render();
    const [ok, acct] = await Promise.all([keep(r), saveToAccount(id as string, coloringDesign(id as string)?.name ?? "Coloring", r)]);
    setSaveNote(acct === "saved" ? "Saved ✓ It's in My Designs too, on any device."
      : ok && acct === "signed-out" ? "Saved ✓ on this device. Log in to keep it in My Designs too."
      : ok ? "Saved ✓ on this device. (My Designs didn't take it this time. Try Save again later.)" : "Couldn't save. Use Download to keep a copy.");
  }
  async function showGifts(r: ColorResult) {
    void keep(r);
    if (r.src.length > 4_500_000) throw new Error("This picture is too large to move. Try downloading it instead.");
    setPicked(r);
  }
  async function toProduct(r: ColorResult, search?: string, quick = false) {
    if (r.src.length > 4_500_000) throw new Error("This picture is too large to move. Try downloading it instead.");
    sessionStorage.setItem(HANDOFF, JSON.stringify({ src: r.src, width: r.width, height: r.height, created: Date.now() }));
    // Lets the product tool keep coloring the same page (best effort: storage can be full).
    try { sessionStorage.setItem(HANDOFF_COLORING, JSON.stringify({ lineArt: d!.image, title: d!.name, blankWhite: r.blankWhite, clearSrc: r.blankWhite ? r.clearSrc : undefined })); }
    catch { try { sessionStorage.removeItem(HANDOFF_COLORING); } catch { /* ignore */ } }
    window.location.assign("/creative-studio/products?fromStudio=1" + (search ? "&q=" + encodeURIComponent(search) : "") + (quick ? "&quick=1" : ""));
  }
  async function download(render: () => Promise<ColorResult>) {
    const r = await render(); void keep(r);
    const img = new Image(); img.src = r.src; await img.decode();
    const c = document.createElement("canvas"); c.width = r.width; c.height = r.height;
    const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0);
    const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `NOVEA-${d!.id}.png`; a.click();
  }
  return <>{picked && <LooksGreatOn result={picked} onPick={s => void toProduct(picked, s)} onAll={() => void toProduct(picked)} onBack={() => setPicked(null)} onQuick={s => void toProduct(picked, s, true)} />}
  <ColorPicture lineArt={d.image} startLayer={saved.layer} startWhite={saved.white} title={d.name+(artCredit(d.id)?" · "+artCredit(d.id):"")} doneLabel="🎁 Put it on a gift" onDone={showGifts}
    onClose={() => window.location.assign("/creative-studio/gallery")}
    extra={render => <>
      <button type="button" onClick={() => void saveNow(render)} style={{ border: "1px solid #652C46", borderRadius: 20, padding: "9px 14px",
        fontWeight: 700, fontSize: 14, cursor: "pointer", minHeight: 40, background: "#fff", color: "#652C46" }}>💾 Save</button>
      <button type="button" onClick={() => void download(render)} style={{ border: "1px solid #652C46", borderRadius: 20, padding: "9px 14px",
        fontWeight: 700, fontSize: 14, cursor: "pointer", minHeight: 40, background: "#fff", color: "#652C46" }}>⬇ Download</button>
      {saveNote && <span role="status" style={{ fontSize: 13, fontWeight: 700, color: "#2F6B3E", alignSelf: "center" }}>{saveNote}</span>}
    </>} /></>;
}
