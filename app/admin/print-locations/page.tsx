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
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
        <thead><tr style={{ textAlign: "left", background: plum, color: "#fff" }}>
          <th style={{ padding: 8 }}>Product</th><th style={{ padding: 8 }}>Category</th><th style={{ padding: 8 }}>Print shop</th><th style={{ padding: 8 }}>Country</th></tr></thead>
        <tbody>{shown.map(p => <tr key={p.blueprintId} style={{ borderBottom: "1px solid #eee", background: p.us === false ? "#FFF4F4" : undefined }}>
          <td style={{ padding: 8 }}>{p.title}</td><td style={{ padding: 8 }}>{p.category}</td><td style={{ padding: 8 }}>{p.printShop}</td>
          <td style={{ padding: 8, fontWeight: 700, color: p.us ? "#2F6B3E" : p.us === false ? "#8a1f3d" : "#555" }}>
            {p.us ? "🇺🇸 " : ""}{p.country ? COUNTRY[p.country] ?? p.country : "Not sure yet"}</td></tr>)}</tbody>
      </table></>}
      <p style={{ fontSize: 13, color: "#7A6A70", marginTop: 14 }}>This covers the products in your main shop list. A few special products (like some keepsakes) are set up separately and may not appear here.</p>
    </>}
  </main>;
}
