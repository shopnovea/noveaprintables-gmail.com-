"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner check (12/28 "everything is so expensive"): products priced well above what
 * shoppers usually pay for that kind of item. Nothing is hidden unless she taps Hide. */
type Item = { blueprintId: number; title: string; category: string; image: string; priceFromCents: number | null };
const plum = "#652C46";
// Kind of item → most shoppers won't pay more than this (starting price, dollars).
const LIMITS: [RegExp, number, string][] = [
  [/\b(ornaments?)\b/i, 22, "ornaments"],
  [/\b(shorts?|joggers?|sweatpants?|leggings?|pants)\b/i, 35, "shorts & pants"],
  [/\b(hoodie|sweatshirt|crewneck|pullover|zip)\b/i, 50, "hoodies & sweatshirts"],
  [/\b(polo|button|blouse|jacket|vest|cardigan|sweater)\b/i, 45, "polos, jackets & sweaters"],
  [/\b(tee|t-shirt|shirt|tank|top|onesie|bodysuit)\b/i, 32, "tees & tops"],
  [/\b(mug|cup)\b/i, 25, "mugs"],
  [/\b(tumbler|bottle|flask|wine glass|pint glass)\b/i, 35, "tumblers & bottles"],
  [/\b(tote|bag|backpack|pouch)\b/i, 35, "bags"],
  [/\b(phone|case|airpods?)\b/i, 30, "phone cases"],
  [/\b(sticker|magnet|pin|keychain|key ?ring)\b/i, 12, "small items"],
  [/\b(candle)\b/i, 35, "candles"],
  [/\b(necklace|bracelet|earrings?|ring|pendant|jewelry)\b/i, 45, "jewelry"],
  [/\b(sign|banner|flag)\b/i, 32, "signs & banners"],
];
const money = (c: number) => "$" + (c / 100).toFixed(2);

export default function Pricey() {
  const [rows, setRows] = useState<(Item & { limit: number; kind: string })[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [done, setDone] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { void fetch("/api/expansion-catalog", { cache: "no-store" }).then(r => r.json()).then(d => {
    const items: Item[] = Array.isArray(d?.items) ? d.items : [];
    const out = items.flatMap(i => {
      if (i.priceFromCents == null) return [];
      const hit = LIMITS.find(([re]) => re.test(i.title));
      const limit = hit ? hit[1] : 60, kind = hit ? hit[2] : "other items";
      return i.priceFromCents > limit * 100 ? [{ ...i, limit, kind }] : [];
    }).sort((a, b) => a.kind.localeCompare(b.kind) || (b.priceFromCents ?? 0) - (a.priceFromCents ?? 0));
    setRows(out);
  }).catch(() => setRows([])); }, []);
  async function hideChecked() {
    if (!picked.size || !window.confirm(`Hide ${picked.size} product${picked.size === 1 ? "" : "s"} from the shop?\n\nNothing is deleted. You can show them again from NOVÉA Management.`)) return;
    setBusy(true); setMsg("");
    const { data } = await supabase.auth.getSession(); const token = data.session?.access_token;
    if (!token) { setMsg("Sign in to NOVÉA Management first."); setBusy(false); return; }
    let ok = 0;
    for (const id of picked) {
      const row = rows?.find(r => r.blueprintId === id); if (!row) continue;
      const r = await fetch("/api/hidden-photos", { method: "POST", cache: "no-store", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "hideProduct", id, title: row.title }) }).catch(() => null);
      if (r?.ok) { ok++; setDone(s => new Set(s).add(id)); }
    }
    setPicked(new Set()); setBusy(false);
    setMsg(`Hidden ${ok}. They disappear from the shop within a minute.`);
  }
  const shown = rows?.filter(r => !done.has(r.blueprintId)) ?? [];
  return <main style={{ maxWidth: 900, margin: "30px auto", padding: 16, fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: plum }}>← NOVÉA Management</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum }}>Pricey products</h1>
    <p style={{ lineHeight: 1.6 }}>These start at more than most shoppers pay for that kind of item (for example shorts over $35, mugs over $25).
      Prices come from Printify&apos;s cost, shipping and your small profit, so they can&apos;t be lowered much. Tick the ones to take down and tap Hide.
      Nothing is hidden until you do.</p>
    {msg && <p role="status" style={{ background: "#EEF7EE", padding: 10, borderRadius: 8, fontWeight: 700 }}>{msg}</p>}
    {!rows ? <p>Checking prices…</p> : !shown.length ? <p>Nothing over the limits. 🎉</p> : <>
      <div style={{ position: "sticky", top: 0, background: "#fff", padding: "10px 0", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", zIndex: 2 }}>
        <b>{shown.length} pricey products</b>
        <button type="button" onClick={() => setPicked(new Set(shown.map(r => r.blueprintId)))} style={{ border: `1px solid ${plum}`, background: "#fff", color: plum, borderRadius: 18, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>Tick all</button>
        <button type="button" onClick={() => setPicked(new Set())} style={{ border: `1px solid ${plum}`, background: "#fff", color: plum, borderRadius: 18, padding: "8px 14px", fontWeight: 700, cursor: "pointer" }}>Untick all</button>
        <button type="button" disabled={!picked.size || busy} onClick={() => void hideChecked()} style={{ border: 0, background: "#8a1f3d", color: "#fff", borderRadius: 18, padding: "9px 16px", fontWeight: 700, cursor: "pointer", opacity: picked.size && !busy ? 1 : .5 }}>
          {busy ? "Hiding…" : `Hide checked (${picked.size})`}</button>
      </div>
      {shown.map((r, i) => <div key={r.blueprintId}>
        {(i === 0 || shown[i - 1].kind !== r.kind) && <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 19, margin: "18px 0 6px" }}>{r.kind[0].toUpperCase() + r.kind.slice(1)} (over ${r.limit})</h2>}
        <label style={{ display: "flex", gap: 12, alignItems: "center", padding: "8px 0", borderBottom: "1px solid #eee", cursor: "pointer" }}>
          <input type="checkbox" checked={picked.has(r.blueprintId)} onChange={e => setPicked(s => { const n = new Set(s); if (e.target.checked) n.add(r.blueprintId); else n.delete(r.blueprintId); return n; })} />
          {r.image ? <img src={r.image} alt="" style={{ width: 56, height: 56, objectFit: "contain", background: "#F4F2F0", borderRadius: 8 }} /> : null}
          <span style={{ flex: 1 }}>{r.title}</span><b>from {money(r.priceFromCents as number)}</b>
        </label></div>)}
    </>}
  </main>;
}
