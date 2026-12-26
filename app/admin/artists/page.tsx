"use client";
import { useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner only, look-only list of artist submissions (owner, 12/21). */
type Sub = { kind?: string; id: string; at: string; name: string; email: string; credit: string; title: string; note: string; type: string; size: number; agreementVersion: string; signedAs: string; view: string | null; payTo?: string };

export default function ArtistSubmissionsPage() {
  const [subs, setSubs] = useState<Sub[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true); setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw Error("Sign in to NOVÉA Management first.");
      const r = await fetch("/api/admin/artists", { method: "POST", headers: { Authorization: "Bearer " + token } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not load submissions.");
      setSubs(d.submissions ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load submissions."); }
    finally { setBusy(false); }
  }
  return <main style={{ maxWidth: 980, margin: "0 auto", padding: "30px 20px 60px", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: "#652C46" }}>← Admin</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>Artist submissions</h1>
    <p style={{ background: "#EEF7F0", border: "1px solid #B9DCC3", borderRadius: 10, padding: "10px 14px" }}>✅ Safe to press: this page only shows what artists sent. It doesn&apos;t accept, decline, publish or email anyone.</p>
    <button type="button" onClick={load} disabled={busy} style={{ background: "#652C46", color: "#fff", border: 0, borderRadius: 22, padding: "12px 22px", fontWeight: 700, cursor: "pointer" }}>{busy ? "Loading…" : "Show submissions"}</button>
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    {subs && subs.length === 0 && <p>No submissions yet.</p>}
    {subs && subs.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 16, marginTop: 20 }}>
      {subs.map(s => <div key={s.id} style={{ border: "1px solid #EADDE3", borderRadius: 14, padding: 14, background: "#fff" }}>
        {s.view && s.type !== "application/pdf"
          ? <a href={s.view} target="_blank" rel="noopener"><img src={s.view} alt={s.title} style={{ width: "100%", height: 220, objectFit: "contain", background: "#f7f5f1", borderRadius: 8 }} /></a>
          : s.view ? <a href={s.view} target="_blank" rel="noopener" style={{ color: "#652C46", fontWeight: 700 }}>Open PDF</a> : <p>File missing</p>}
        <h2 style={{ fontSize: 18, margin: "10px 0 4px", fontFamily: "Georgia, serif", color: "#652C46" }}>{s.title}</h2>
        <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 700 }}>{s.kind === "color" ? "🎨 Finished color design" : "✏️ Line art for coloring"}</p>
        <p style={{ margin: "2px 0", fontSize: 14 }}>{s.name} · <a href={"mailto:" + s.email} style={{ color: "#652C46" }}>{s.email}</a></p>
        <p style={{ margin: "2px 0", fontSize: 13, color: "#604f55" }}>Credit as: {s.credit} · {new Date(s.at).toLocaleString()}</p>
        <p style={{ margin: "2px 0", fontSize: 13, color: "#604f55" }}>Pay to: {s.payTo || "not given yet (ask by email)"}</p>
        <p style={{ margin: "2px 0", fontSize: 13, color: "#604f55" }}>Signed “{s.signedAs}”, agreement v{s.agreementVersion} · {Math.round(s.size / 1024)} KB</p>
        {s.note && <p style={{ margin: "6px 0 0", fontSize: 14 }}>“{s.note}”</p>}
      </div>)}
    </div>}
  </main>;
}
