"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner 12/31: "Where is each product printed?" Read-only list. */
type P = { blueprintId: number; title: string; category: string; printShop: string; country: string; us: boolean | null };
const plum = "#652C46";
const COUNTRY: Record<string, string> = { US: "United States", USA: "United States", CN: "China", GB: "United Kingdom", UK: "United Kingdom",
  LV: "Latvia", DE: "Germany", CA: "Canada", AU: "Australia", PL: "Poland", CZ: "Czechia", ES: "Spain", FR: "France", NL: "Netherlands", IT: "Italy", LT: "Lithuania" };

export default function PrintLocations() {
  const [list, setList] = useState<P[] | null>(null), [counts, setCounts] = useState<Record<string, number>>({});
  const [err, setErr] = useState("");
  // Owner 12/31: which of these could move to a U.S. print shop (looks only; nothing switches).
  const [usOpt, setUsOpt] = useState<Record<number, { ok: boolean; us: string[] }>>({}), [checking, setChecking] = useState("");
  // Owner 12/31: move a product to its U.S. print shop (check costs, then confirm).
  const [sw, setSw] = useState<Record<number, { busy?: string; check?: { from: string; printer: string; options: number; now: { low: number; high: number }; usLowest: { low: number; high: number } }; done?: string; err?: string }>>({});
  async function switchStep(id: number, step: "switchCheck" | "switchConfirm") {
    setSw(m => ({ ...m, [id]: { ...m[id], busy: step === "switchCheck" ? "Checking costs… (up to a minute)" : "Switching…", err: undefined } }));
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/print-locations", { method: "POST", cache: "no-store",
        headers: { Authorization: "Bearer " + (data.session?.access_token ?? ""), "Content-Type": "application/json" }, body: JSON.stringify({ action: step, id }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error ?? "HTTP " + r.status);
      if (step === "switchCheck") setSw(m => ({ ...m, [id]: { check: j } }));
      else setSw(m => ({ ...m, [id]: { done: `Switched to ${j.printer} 🇺🇸. Prices kept on ${j.kept} option${j.kept === 1 ? "" : "s"}` +
        (j.raised?.length ? `; raised on ${j.raised.length} (to keep your $5 profit): ` + (j.raised as Array<{ option: string; from: number; to: number }>).map(x => `${x.option} $${(x.from / 100).toFixed(2)} → $${(x.to / 100).toFixed(2)}`).join(", ") : "") +
        (j.added ? `; ${j.added} new option${j.added === 1 ? "" : "s"}.` : ".") } }));
    } catch (e) { setSw(m => ({ ...m, [id]: { ...m[id], busy: undefined, err: e instanceof Error ? e.message : "Failed." } })); }
  }
  const $ = (c: number) => "$" + (c / 100).toFixed(2);
  const [hideMsg, setHideMsg] = useState(""), [hiding, setHiding] = useState(false);
  async function hideAll() {
    const ids = (list ?? []).filter(p => p.us === false && !sw[p.blueprintId]?.done).map(p => p.blueprintId);
    if (!ids.length || !window.confirm(`Hide ${ids.length} products printed outside the U.S. from your shop? You can show them again in Hidden products & photos.`)) return;
    setHiding(true); setHideMsg("");
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/print-locations", { method: "POST", cache: "no-store",
        headers: { Authorization: "Bearer " + (data.session?.access_token ?? ""), "Content-Type": "application/json" }, body: JSON.stringify({ action: "hideNonUS", ids }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error ?? "HTTP " + r.status);
      setHideMsg(`Done: ${j.hidden} products hidden from your shop. They'll disappear from the shop within a minute.`);
      await load();
    } catch (e) { setHideMsg(e instanceof Error ? e.message : "Failed."); }
    finally { setHiding(false); }
  }
  async function checkUS() {
    const ids = (list ?? []).filter(p => p.us !== true).map(p => p.blueprintId);
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) { setErr("Sign in to NOVÉA Management first."); return; }
    for (let k = 0; k < ids.length; k += 20) {
      setChecking(`Checking ${Math.min(k + 20, ids.length)} of ${ids.length}…`);
      try {
        const r = await fetch("/api/admin/print-locations", { method: "POST", cache: "no-store",
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ action: "usOptions", ids: ids.slice(k, k + 20) }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) setUsOpt(m => { const n = { ...m }; for (const x of j.results as Array<{ blueprintId: number; ok: boolean; us: string[] }>) n[x.blueprintId] = x; return n; });
      } catch { /* the rest still run */ }
    }
    setChecking("");
  }
  async function load() {
    setErr(""); setList(null);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw Error("Sign in to NOVÉA Management first.");
      const r = await fetch("/api/admin/print-locations", { method: "POST", cache: "no-store", headers: { Authorization: "Bearer " + token } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error ?? "HTTP " + r.status);
      setList(j.products); setCounts(j.counts);
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not load."); setList([]); }
  }
  useEffect(() => { void load(); }, []);
  // Owner 12/31: only list products printed OUTSIDE the U.S. (there are a lot of products).
  const shown = (list ?? []).filter(p => p.us !== true);
  return <main style={{ maxWidth: 900, margin: "30px auto", padding: 16, fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: plum }}>← NOVÉA Management</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum }}>Where is each product printed?</h1>
    <p style={{ lineHeight: 1.6 }}>Lists only the products whose Printify print shop is <b>outside the U.S.</b> Only looks; nothing changes.</p>
    {err && <p role="alert" style={{ background: "#FBECEF", color: "#8a1f3d", padding: 10, borderRadius: 8, fontWeight: 700 }}>{err}</p>}
    {list === null ? <p>Checking each print shop… (up to a minute)</p> : <>
      <p style={{ fontSize: 17 }}>
        <b style={{ color: "#2F6B3E" }}>🇺🇸 U.S.: {counts.us ?? 0}</b> · <b style={{ color: "#8a1f3d" }}>Other countries: {counts.notUs ?? 0}</b>
        {counts.unknown ? <> · <b>Not sure yet: {counts.unknown}</b> <button type="button" onClick={() => void load()} style={{ marginLeft: 6 }}>Check again</button></> : null}
        {" "}· Total: {counts.total ?? 0}</p>
      {shown.length === 0 ? <p style={{ background: "#EEF7EE", padding: 12, borderRadius: 8, fontWeight: 700 }}>🇺🇸 Every product in this list is printed in the U.S.</p> :
      <><p>These products are printed <b>outside the U.S.</b> (or the country couldn&apos;t be checked yet):</p>
      <p><button type="button" disabled={hiding} onClick={() => void hideAll()}
        style={{ background: "#8a1f3d", color: "#fff", border: 0, borderRadius: 20, padding: "10px 16px", fontWeight: 700, cursor: "pointer", marginRight: 10 }}>
        {hiding ? "Hiding…" : `Hide all ${shown.filter(p => p.us === false && !sw[p.blueprintId]?.done).length} from my shop`}</button>
        {hideMsg && <b style={{ color: hideMsg.startsWith("Done") ? "#2F6B3E" : "#8a1f3d" }}>{hideMsg}</b>}</p>
      <p><button type="button" disabled={!!checking} onClick={() => void checkUS()}
        style={{ background: plum, color: "#fff", border: 0, borderRadius: 20, padding: "10px 16px", fontWeight: 700, cursor: "pointer" }}>
        {checking || "Check which can move to a U.S. print shop"}</button></p>
      {Object.keys(usOpt).length > 0 && (() => { const done = shown.filter(p => usOpt[p.blueprintId]?.ok);
        const can = done.filter(p => usOpt[p.blueprintId].us.length).length;
        return <p style={{ fontSize: 17 }}><b style={{ color: "#2F6B3E" }}>Can move to a U.S. shop: {can}</b> · <b>No U.S. shop (stays as is): {done.length - can}</b>
          {done.length < shown.length ? <> · Not checked yet: {shown.length - done.length}</> : null}</p>; })()}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead><tr style={{ textAlign: "left", background: plum, color: "#fff" }}>
          <th style={{ padding: 8 }}>Product</th><th style={{ padding: 8 }}>Category</th><th style={{ padding: 8 }}>Print shop</th><th style={{ padding: 8 }}>Country</th><th style={{ padding: 8 }}>U.S. option</th></tr></thead>
        <tbody>{shown.map(p => <tr key={p.blueprintId} style={{ borderBottom: "1px solid #eee", background: p.us === false ? "#FFF4F4" : undefined }}>
          <td style={{ padding: 8 }}>{p.title}</td><td style={{ padding: 8 }}>{p.category}</td><td style={{ padding: 8 }}>{p.printShop}</td>
          <td style={{ padding: 8, fontWeight: 700, color: p.us ? "#2F6B3E" : p.us === false ? "#8a1f3d" : "#555" }}>
            {p.us ? "🇺🇸 " : ""}{p.country ? COUNTRY[p.country] ?? p.country : "Not sure yet"}</td>
          <td style={{ padding: 8, fontSize: 13 }}>{!usOpt[p.blueprintId] ? "—" : !usOpt[p.blueprintId].ok ? "Couldn't check" :
            usOpt[p.blueprintId].us.length ? <div><b style={{ color: "#2F6B3E" }}>🇺🇸 Yes: {usOpt[p.blueprintId].us.slice(0, 2).join(", ")}{usOpt[p.blueprintId].us.length > 2 ? " +" + (usOpt[p.blueprintId].us.length - 2) : ""}</b>
              {(() => { const st = sw[p.blueprintId] ?? {};
                if (st.done) return <p style={{ color: "#2F6B3E", fontWeight: 700, margin: "6px 0 0" }}>{st.done}</p>;
                return <div style={{ marginTop: 6 }}>
                  {st.check && <p style={{ margin: "0 0 6px" }}>Now: {$(st.check.now.low)}{st.check.now.high !== st.check.now.low ? "–" + $(st.check.now.high) : ""} from {st.check.from}.<br />
                    {st.check.printer} 🇺🇸 lowest price that keeps your $5 profit: {$(st.check.usLowest.low)}{st.check.usLowest.high !== st.check.usLowest.low ? "–" + $(st.check.usLowest.high) : ""} ({st.check.options} options).<br />
                    Your prices stay the same where they still make $5; only lower ones would go up.</p>}
                  <button type="button" disabled={!!st.busy} onClick={() => void switchStep(p.blueprintId, st.check ? "switchConfirm" : "switchCheck")}
                    style={{ background: plum, color: "#fff", border: 0, borderRadius: 16, padding: "6px 12px", fontWeight: 700, cursor: "pointer" }}>
                    {st.busy ?? (st.check ? "Yes, switch to the U.S. shop" : "Check cost to switch")}</button>
                  {st.err && <p style={{ color: "#8a1f3d", fontWeight: 700, margin: "4px 0 0" }}>{st.err}</p>}</div>; })()}</div> : "No U.S. shop"}</td></tr>)}</tbody>
      </table></>}
      <p style={{ fontSize: 13, color: "#7A6A70", marginTop: 14 }}>This covers the products in your main shop list. A few special products (like some keepsakes) are set up separately and may not appear here.</p>
    </>}
  </main>;
}
