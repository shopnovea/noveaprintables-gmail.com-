"use client";
import { useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner only, look-only: what to pay each artist for a quarter (owner 12/21). */
type Line = { orderId: string; date: string; product: string; page: string; priceCents: number; shareCents: number };
type Res = { year: number; quarter: number; orders: number; counted: number; untracked: number; skipped: number; artistPages: number; artists: Array<{ artist: string; items: number; owedCents: number; lines: Line[] }> };
const money = (c: number) => "$" + (c / 100).toFixed(2);

export default function ArtistEarningsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [quarter, setQuarter] = useState(Math.floor(now.getMonth() / 3) + 1);
  const [res, setRes] = useState<Res | null>(null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true); setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw Error("Sign in to NOVÉA Management first.");
      const r = await fetch("/api/admin/artist-earnings", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ year, quarter }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not load.");
      setRes(d);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load."); } finally { setBusy(false); }
  }
  const sel: React.CSSProperties = { padding: "9px 10px", borderRadius: 8, border: "1px solid #CDBFC5", fontSize: 16 };
  return <main style={{ maxWidth: 900, margin: "0 auto", padding: "30px 20px 60px", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: "#652C46" }}>← Admin</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>Artist earnings</h1>
    <p style={{ background: "#EEF7F0", border: "1px solid #B9DCC3", borderRadius: 10, padding: "10px 14px" }}>✅ Safe to press: this only shows what you owe. It doesn&apos;t pay or email anyone. Each item earns the artist 5% of its price, at least $1.00. Pay after each quarter (by Jan 30, Apr 30, Jul 30, Oct 30) when an artist is owed $10 or more.</p>
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <select style={sel} value={quarter} onChange={e => setQuarter(Number(e.target.value))}>{[1, 2, 3, 4].map(q => <option key={q} value={q}>{["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"][q - 1]}</option>)}</select>
      <select style={sel} value={year} onChange={e => setYear(Number(e.target.value))}>{[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(y => <option key={y}>{y}</option>)}</select>
      <button type="button" onClick={load} disabled={busy} style={{ background: "#652C46", color: "#fff", border: 0, borderRadius: 22, padding: "11px 20px", fontWeight: 700, cursor: "pointer" }}>{busy ? "Loading…" : "Show earnings"}</button>
    </div>
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    {res && <>
      {res.artistPages === 0 && <p style={{ marginTop: 18 }}>No artist pages are on the site yet, so nobody is owed anything.</p>}
      {res.artistPages > 0 && res.artists.length === 0 && <p style={{ marginTop: 18 }}>No sales with artist pictures in this quarter.</p>}
      {res.artists.map(a => <section key={a.artist} style={{ border: "1px solid #EADDE3", borderRadius: 14, padding: 16, background: "#fff", marginTop: 18 }}>
        <h2 style={{ margin: "0 0 6px", fontFamily: "Georgia, serif", color: "#652C46" }}>{a.artist}: you owe {money(a.owedCents)}</h2>
        <p style={{ margin: "0 0 10px" }}>{a.items} item{a.items === 1 ? "" : "s"} sold{a.owedCents < 1000 ? " · under $10, so this carries over to next quarter" : ""}</p>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}><thead><tr>{["Date", "Order", "Product", "Picture", "Price", "Artist earns"].map(h => <th key={h} style={{ textAlign: "left", borderBottom: "1px solid #EADDE3", padding: "6px 4px" }}>{h}</th>)}</tr></thead>
          <tbody>{a.lines.map((l, i) => <tr key={i}>{[l.date, l.orderId, l.product, l.page, money(l.priceCents), money(l.shareCents)].map((v, j) => <td key={j} style={{ padding: "6px 4px", borderBottom: "1px solid #F3ECEF" }}>{v}</td>)}</tr>)}</tbody></table>
      </section>)}
      <p style={{ fontSize: 13, color: "#604f55", marginTop: 16 }}>{res.orders} real orders this quarter · {res.counted} with page tracking · {res.skipped} refunded or cancelled (not counted). Orders placed before tracking started can&apos;t be counted.</p>
    </>}
  </main>;
}
