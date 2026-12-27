"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner tool (12/27): bring designs she made and saved in Printify onto the site.
 * Printify is only read; nothing is published, ordered or changed there. */
type Row = { id: string; title: string; created: string; photo: string; onSite: boolean };
type OnSite = { id: string; title: string; design: string; mockups: string[]; showInShop: boolean };
const plum = "#652C46";

async function ownerPost(json: unknown) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw Error("Sign in to NOVÉA Management first.");
  const r = await fetch("/api/admin/printify-pull", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(115000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(json) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(String((body as { error?: string }).error ?? "HTTP " + r.status));
  return body as Record<string, unknown>;
}

export default function PrintifyPull() {
  const [rows, setRows] = useState<Row[] | null>(null), [onSite, setOnSite] = useState<OnSite[]>([]);
  const [busy, setBusy] = useState(""), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  // Owner 12/27: show the result right under the button she tapped (the top of the page was out of view).
  const [cardNote, setCardNote] = useState<Record<string, { ok: boolean; text: string }>>({});
  async function load() {
    setErr("");
    try { const r = await ownerPost({ action: "list" }); setRows(r.products as Row[]); setOnSite(r.onSite as OnSite[]); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not load."); setRows([]); }
  }
  useEffect(() => { void load(); }, []);
  async function act(action: string, productId: string, extra: Record<string, unknown> = {}) {
    setBusy(productId + action); setMsg(""); setErr("");
    try { const r = await ownerPost({ action, productId, ...extra }); const t = String(r.message ?? "Done.");
      setMsg(t); setCardNote(n => ({ ...n, [productId]: { ok: true, text: t } })); await load(); }
    catch (e) { const t = e instanceof Error ? (/HTTP 50[24]|time|abort/i.test(e.message + e.name) ? "Printify took too long to answer. Nothing was added. Try again in a minute." : e.message) : "Failed.";
      setErr(t); setCardNote(n => ({ ...n, [productId]: { ok: false, text: t } })); }
    finally { setBusy(""); }
  }
  const btn = (on: boolean) => ({ background: on ? "#fff" : plum, color: on ? plum : "#fff", border: `1px solid ${plum}`, borderRadius: 20,
    padding: "9px 14px", fontWeight: 700, cursor: "pointer" } as const);
  return <main style={{ maxWidth: 900, margin: "30px auto", padding: 16, fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: plum }}>← NOVÉA Management</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum }}>Pull designs from Printify</h1>
    <p style={{ lineHeight: 1.6 }}>Make a product in Printify and click <b>Save products</b> (no need to publish). It shows up here.
      Tap <b>Use on my site</b> and wait up to a minute: its product photos are added to that same product in your shop,
      and its design goes into Ready designs so shoppers can put it on anything. Printify is only read; nothing there changes.</p>
    {msg && <p role="status" style={{ background: "#EEF7EE", padding: 10, borderRadius: 8 }}>{msg}</p>}
    {err && <p role="alert" style={{ background: "#FBECEF", color: "#8a1f3d", padding: 10, borderRadius: 8, fontWeight: 700 }}>{err}</p>}
    {onSite.length > 0 && <section style={{ margin: "18px 0" }}>
      <h2 style={{ fontFamily: "Georgia, serif", color: plum }}>On your site now</h2>
      {onSite.map(d => <div key={d.id} style={{ display: "flex", gap: 12, alignItems: "center", borderBottom: "1px solid #eee", padding: "8px 0", flexWrap: "wrap" }}>
        <img src={d.design} alt="" style={{ width: 70, height: 70, objectFit: "contain", background: "#F4F2F0", borderRadius: 8 }} />
        <b style={{ flex: "1 1 200px" }}>{d.title}</b>
        <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input type="checkbox" checked={d.showInShop} disabled={!d.mockups.length || !!busy}
            onChange={e => void act("shop", d.id, { showInShop: e.target.checked })} />Show photos on the product</label>
        <button type="button" style={btn(true)} disabled={!!busy} onClick={() => void act("remove", d.id)}>Remove from site</button>
      </div>)}
    </section>}
    <h2 style={{ fontFamily: "Georgia, serif", color: plum }}>Saved in Printify</h2>
    {rows === null ? <p>Loading your Printify products… (this can take a few seconds)</p> :
      rows.length === 0 ? <p>No saved products found. In Printify, finish a product and click Save products.</p> :
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16 }}>
        {rows.map(r => <div key={r.id} style={{ border: "1px solid #EADDE3", borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
          {r.photo ? <img src={r.photo} alt="" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "#F4F2F0", borderRadius: 8 }} />
            : <div style={{ aspectRatio: "1/1", background: "#F4F2F0", borderRadius: 8 }} />}
          <b style={{ fontSize: 14 }}>{r.title}</b>
          <button type="button" style={btn(r.onSite)} disabled={!!busy} onClick={() => void act("use", r.id)}>
            {busy === r.id + "use" ? "Copying… (up to a minute)" : r.onSite ? "Update on my site" : "Use on my site"}</button>
          {cardNote[r.id] && <p role="status" style={{ margin: 0, fontSize: 13, fontWeight: 700, color: cardNote[r.id].ok ? "#2F6B3E" : "#8a1f3d" }}>{cardNote[r.id].text}</p>}
        </div>)}
      </div>}
  </main>;
}
