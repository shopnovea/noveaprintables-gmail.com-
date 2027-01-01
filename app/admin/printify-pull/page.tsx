"use client";
import { PERSONALIZE_DESIGNS } from "../../../lib/personalize-designs";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner tool (12/27): bring designs she made and saved in Printify onto the site.
 * Printify is only read; nothing is published, ordered or changed there. */
type Row = { id: string; title: string; created: string; photo: string; onSite: boolean };
type OnSite = { id: string; title: string; design: string; mockups: string[]; showInShop: boolean; inReady?: boolean; designHash?: string; readyId?: string; designName?: string };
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
  // Owner 12/28: her Printify "My library" pictures → Ready designs.
  const [lib, setLib] = useState<{ id: string; name: string; photo: string; added: boolean }[] | null>(null);
  const [libLoading, setLibLoading] = useState(false);
  // Owner 12/31: hide items she doesn't want on this page (Printify is not changed).
  const [hidden, setHidden] = useState<string[]>([]), [showHidden, setShowHidden] = useState(false);
  // Owner 12/31: fold "On your site now" and "Saved in Printify" open or closed (remembered on this device).
  const [fold, setFold] = useState<Record<string, boolean>>({});
  useEffect(() => { try { setFold(JSON.parse(localStorage.getItem("novea-pull-fold") || "{}")); } catch { /* ignore */ } }, []);
  const toggle = (k: string) => setFold(f => { const n = { ...f, [k]: !f[k] }; try { localStorage.setItem("novea-pull-fold", JSON.stringify(n)); } catch { /* ignore */ } return n; });
  const foldHead = (k: string, label: string, count: number) => <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "18px 0 8px" }}>
    <button type="button" onClick={() => toggle(k)} aria-expanded={!fold[k]}
      style={{ background: "none", border: 0, padding: 0, font: "inherit", color: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
      <span aria-hidden="true" style={{ fontSize: 18, width: 18 }}>{fold[k] ? "▸" : "▾"}</span>{label} <span style={{ fontSize: 15, color: "#7A6A70", fontWeight: 400 }}>({count}) · {fold[k] ? "show" : "hide"}</span>
    </button></h2>;
  async function hide(id: string, on: boolean) {
    setHidden(h => on ? [id, ...h.filter(x => x !== id)] : h.filter(x => x !== id));
    try { const r = await ownerPost({ action: "hide", productId: id, hidden: on }); if (Array.isArray(r.hidden)) setHidden(r.hidden as string[]); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not save."); }
  }
  const hideBtn = (id: string) => <button type="button" onClick={() => void hide(id, !hidden.includes(id))}
    style={{ background: "none", border: "none", color: "#7A6A70", textDecoration: "underline", cursor: "pointer", fontSize: 13, padding: 2 }}>
    {hidden.includes(id) ? "Show on this page again" : "Hide from this page"}</button>;
  async function loadLib() {
    setLibLoading(true); setErr("");
    try { const r = await ownerPost({ action: "library" }); setLib(r.uploads as typeof lib); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not load your library."); }
    finally { setLibLoading(false); }
  }
  async function load() {
    setErr("");
    try { const r = await ownerPost({ action: "list" }); setRows(r.products as Row[]); setOnSite(r.onSite as OnSite[]);
      if (Array.isArray(r.hidden)) setHidden(r.hidden as string[]); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not load."); setRows([]); }
  }
  useEffect(() => { void load(); }, []);
  async function act(action: string, productId: string, extra: Record<string, unknown> = {}) {
    setBusy(productId + action); setMsg(""); setErr("");
    try { const r = await ownerPost({ action, productId, ...extra }); const t = String(r.message ?? "Done.");
      setMsg(t); setCardNote(n => ({ ...n, [productId]: { ok: true, text: t } }));
      if (action === "libuse") setLib(l => l ? l.map(x => x.id === productId ? { ...x, added: true } : x) : l);
      else if (action === "remove") {
        setOnSite(list => list.filter(x => x.id !== productId));
        setRows(list => list ? list.map(x => x.id === productId ? { ...x, onSite: false } : x) : list);
        setLib(l => l ? l.map(x => "lib-" + x.id === productId ? { ...x, added: false } : x) : l);
      }
      // Owner 1/1: out of Ready designs; the library picture stays here with its Add button.
      else if (action === "inready") {
        const on = extra.inReady === true;
        if (productId.startsWith("lib-")) { setLib(l => l ? l.map(x => "lib-" + x.id === productId ? { ...x, added: on } : x) : l); setCardNote(n => ({ ...n, [productId.slice(4)]: { ok: true, text: t } })); }
        setOnSite(list => { const hash = list.find(x => x.id === productId)?.designHash;
          return list.filter(x => on || x.id !== productId || !x.id.startsWith("lib-"))
            .map(x => x.id === productId || (!on && hash && x.designHash === hash) ? { ...x, inReady: on ? undefined : false } : x); });
      }
      // Owner 12/29: small changes save in place; the page doesn't reload and jump around.
      else if (action === "ready" || action === "name" || action === "shop")
        setOnSite(list => list.map(x => x.id !== productId ? x : action === "ready" ? { ...x, readyId: (extra.readyId as string) || undefined }
          : action === "name" ? { ...x, designName: (extra.designName as string) || undefined } : { ...x, showInShop: !!extra.showInShop }));
      else await load(); }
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
      {foldHead("onSite", "On your site now", onSite.length)}
      {!fold.onSite && onSite.map(d => <div key={d.id} style={{ display: "flex", gap: 12, alignItems: "center", borderBottom: "1px solid #eee", padding: "8px 0", flexWrap: "wrap" }}>
        <img src={d.design} alt="" style={{ width: 70, height: 70, objectFit: "contain", background: "#F4F2F0", borderRadius: 8 }} />
        <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 4 }}>
          <b>{d.title}</b>
          <label style={{ fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}>Design name
            <input defaultValue={d.designName ?? ""} placeholder="e.g. Wedding lantern" maxLength={60} disabled={busy.startsWith(d.id)}
              onBlur={e => { const v = e.target.value.trim(); if (v !== (d.designName ?? "")) void act("name", d.id, { designName: v }); }}
              style={{ padding: "5px 8px", borderRadius: 8, border: "1px solid #ccc", flex: 1, minWidth: 0 }} /></label>
        </div>
        <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input type="checkbox" checked={d.showInShop} disabled={!d.mockups.length || busy.startsWith(d.id)}
            onChange={e => void act("shop", d.id, { showInShop: e.target.checked })} />Show photos on the product</label>
        {d.design && !d.readyId && <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input type="checkbox" checked={d.inReady !== false} disabled={busy.startsWith(d.id)}
            onChange={e => void act("inready", d.id, { inReady: e.target.checked })} />In Ready designs</label>}
        <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}>Opens as
          <select value={d.readyId ?? ""} disabled={busy.startsWith(d.id)} onChange={e => void act("ready", d.id, { readyId: e.target.value })}
            style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #ccc", maxWidth: 260 }}>
            <option value="">This picture (as is)</option>
            {PERSONALIZE_DESIGNS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>{busy === d.id + "ready" ? <span style={{ fontSize: 12 }}>Saving…</span> : cardNote[d.id]?.ok && cardNote[d.id]?.text === "Saved ✓" ? <span style={{ fontSize: 12, color: "#2e7d32", fontWeight: 700 }}>Saved ✓</span> : null}</label>
        <button type="button" style={btn(true)} disabled={!!busy} onClick={() => void act("remove", d.id)}>Remove from site</button>
      </div>)}
    </section>}
    <section style={{ margin: "18px 0", padding: 14, background: "#FBF7F8", borderRadius: 12 }}>
      <h2 style={{ fontFamily: "Georgia, serif", color: plum, marginTop: 0 }}>Your Printify library</h2>
      <p style={{ margin: "0 0 10px" }}>Pictures you uploaded or made in Printify (My library). Tap <b>Add to Ready designs</b> and shoppers can put it on any product.</p>
      {lib === null ? <button type="button" style={btn(false)} disabled={libLoading} onClick={() => void loadLib()}>{libLoading ? "Loading your library…" : "Show my library"}</button> :
        lib.length === 0 ? <p>No pictures found in your Printify library.</p> :
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
          {lib.filter(u => showHidden || !hidden.includes("lib-" + u.id)).map(u => <div key={u.id} style={{ border: "1px solid #EADDE3", borderRadius: 12, padding: 8, display: "flex", flexDirection: "column", gap: 6, background: "#fff" }}>
            <img src={u.photo} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "repeating-conic-gradient(#f2f2f2 0 25%,#fff 0 50%) 0 0/16px 16px", borderRadius: 8 }} />
            <b style={{ fontSize: 13 }}>{u.name || "Design"}</b>
            <button type="button" style={btn(u.added)} disabled={!!busy} onClick={() => void act("libuse", u.id)}>
              {busy === u.id + "libuse" ? "Adding…" : u.added ? "Added ✓ (add again)" : "Add to Ready designs"}</button>
            {u.added && <button type="button" disabled={!!busy} onClick={() => void act("inready", "lib-" + u.id, { inReady: false })}
              style={{ background: "none", border: "none", color: "#8a1f3d", fontWeight: 700, textDecoration: "underline", cursor: "pointer", fontSize: 13, padding: 2 }}>
              {busy === "lib-" + u.id + "inready" ? "Removing…" : "Remove from Ready designs"}</button>}
            {cardNote[u.id] && <p role="status" style={{ margin: 0, fontSize: 12, fontWeight: 700, color: cardNote[u.id].ok ? "#2F6B3E" : "#8a1f3d" }}>{cardNote[u.id].text}</p>}
            {hideBtn("lib-" + u.id)}
          </div>)}
        </div>}
    </section>
    {foldHead("saved", "Saved in Printify", rows?.filter(r => showHidden || !hidden.includes(r.id)).length ?? 0)}
    {!fold.saved && <>
    {hidden.length > 0 && <p><label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 14 }}>
      <input type="checkbox" checked={showHidden} onChange={e => setShowHidden(e.target.checked)} />Show hidden items ({hidden.length})</label></p>}
    {rows === null ? <p>Loading your Printify products… (this can take a few seconds)</p> :
      rows.length === 0 ? <p>No saved products found. In Printify, finish a product and click Save products.</p> :
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16 }}>
        {rows.filter(r => showHidden || !hidden.includes(r.id)).map(r => <div key={r.id} style={{ border: "1px solid #EADDE3", borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
          {r.photo ? <img src={r.photo} alt="" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "#F4F2F0", borderRadius: 8 }} />
            : <div style={{ aspectRatio: "1/1", background: "#F4F2F0", borderRadius: 8 }} />}
          <b style={{ fontSize: 14 }}>{r.title}</b>
          <button type="button" style={btn(r.onSite)} disabled={!!busy} onClick={() => void act("use", r.id)}>
            {busy === r.id + "use" ? "Copying… (up to a minute)" : r.onSite ? "Update on my site" : "Use on my site"}</button>
          {/* Owner 1/1: take it off the site from here too; it stays in this list to use again. */}
          {r.onSite && <button type="button" disabled={!!busy} onClick={() => void act("remove", r.id)}
            style={{ background: "none", border: "none", color: "#8a1f3d", fontWeight: 700, textDecoration: "underline", cursor: "pointer", fontSize: 13, padding: 2 }}>
            {busy === r.id + "remove" ? "Removing…" : "Remove from site"}</button>}
          {cardNote[r.id] && <p role="status" style={{ margin: 0, fontSize: 13, fontWeight: 700, color: cardNote[r.id].ok ? "#2F6B3E" : "#8a1f3d" }}>{cardNote[r.id].text}</p>}
          {hideBtn(r.id)}
        </div>)}
      </div>}
    </>}
  </main>;
}
