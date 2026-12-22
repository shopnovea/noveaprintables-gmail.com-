"use client";
import { useState } from "react";
import { supabase } from "../../../lib/supabase";
import { money } from "../../../lib/bulk-pricing";

/** Owner only, look-only list of bulk order requests (owner, 12/21). */
type Req = { id: string; at: string; name: string; email: string; phone: string; product: string; option: string; variant: string; qty: number; sizes: string; needBy: string; notes: string; priceCents: number; discountPct: number; estimateEachCents: number; estimateTotalCents: number; fileType: string; view: string | null };

export default function BulkRequestsPage() {
  const [reqs, setReqs] = useState<Req[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true); setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw Error("Sign in to NOVÉA Management first.");
      const r = await fetch("/api/admin/bulk-requests", { method: "POST", headers: { Authorization: "Bearer " + token } });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not load requests.");
      setReqs(d.submissions ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load requests."); }
    finally { setBusy(false); }
  }
  return <main style={{ maxWidth: 980, margin: "0 auto", padding: "30px 20px 60px", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: "#652C46" }}>← Admin</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>Bulk order requests</h1>
    <p style={{ background: "#EEF7F0", border: "1px solid #B9DCC3", borderRadius: 10, padding: "10px 14px" }}>✅ Safe to press: this page only shows requests. It doesn&apos;t charge, quote, order or email anyone. Before you confirm a price, check the product in <a href="/admin/fix-product" style={{ color: "#652C46" }}>Fix a product</a> so every item keeps at least $5 profit.</p>
    <button type="button" onClick={load} disabled={busy} style={{ background: "#652C46", color: "#fff", border: 0, borderRadius: 22, padding: "12px 22px", fontWeight: 700, cursor: "pointer" }}>{busy ? "Loading…" : "Show requests"}</button>
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    {reqs && reqs.length === 0 && <p>No requests yet.</p>}
    {reqs && reqs.map(r => <div key={r.id} style={{ border: "1px solid #EADDE3", borderRadius: 14, padding: 16, background: "#fff", marginTop: 16 }}>
      <h2 style={{ fontSize: 19, margin: "0 0 6px", fontFamily: "Georgia, serif", color: "#652C46" }}>{r.qty} × {r.product}{r.option ? " — " + r.option : ""}</h2>
      <p style={{ margin: "2px 0" }}>{r.name} · <a href={"mailto:" + r.email + "?subject=Your%20NOV%C3%89A%20bulk%20order%20quote"} style={{ color: "#652C46" }}>{r.email}</a>{r.phone ? " · " + r.phone : ""}</p>
      <p style={{ margin: "2px 0", fontSize: 14, color: "#604f55" }}>{new Date(r.at).toLocaleString()}{r.needBy ? " · needed by " + r.needBy : ""}{r.variant ? " · variant " + r.variant : ""}</p>
      {r.estimateEachCents > 0 && <p style={{ margin: "6px 0" }}>Estimate shown: <b>{money(r.estimateEachCents)} each</b> ({r.discountPct}% off {money(r.priceCents)}) · {money(r.estimateTotalCents)} total</p>}
      {r.sizes && <p style={{ margin: "4px 0" }}><b>Sizes/colors:</b> {r.sizes}</p>}
      {r.notes && <p style={{ margin: "4px 0" }}><b>Notes:</b> {r.notes}</p>}
      {r.view && (r.fileType === "application/pdf" ? <a href={r.view} target="_blank" rel="noopener" style={{ color: "#652C46", fontWeight: 700 }}>Open design PDF</a>
        : <a href={r.view} target="_blank" rel="noopener"><img src={r.view} alt="Customer design" style={{ maxWidth: 260, maxHeight: 200, objectFit: "contain", background: "#f7f5f1", borderRadius: 8, marginTop: 6 }} /></a>)}
    </div>)}
  </main>;
}
