"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner check (12/27): products where Printify couldn't make product photos. Only looks. */
type Row = { blueprintId: number; title: string; tries: number };
const plum = "#652C46";
export default function NoPhotos() {
  const [data, setData] = useState<{ total: number; withPhotos: number; notTriedYet: number; noPhotos: Row[] } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { void (async () => {
    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token; if (!token) throw Error("Sign in to NOVÉA Management first.");
      const r = await fetch("/api/admin/no-photos", { method: "POST", cache: "no-store", headers: { Authorization: "Bearer " + token } });
      const j = await r.json(); if (!r.ok) throw Error(j.error ?? "HTTP " + r.status); setData(j);
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not load."); }
  })(); }, []);
  return <main style={{ maxWidth: 820, margin: "30px auto", padding: 16, fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <p><a href="/admin" style={{ color: plum }}>← NOVÉA Management</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum }}>Products with no product photos</h1>
    <p style={{ lineHeight: 1.6 }}>Your site asks Printify for photos of every product. These are the ones Printify couldn&apos;t make photos for
      (often &quot;Early Access&quot; items, like the key holder). Shoppers can still design them, but the preview may not show.
      This page only looks; to hide one, use <a href="/admin/fix-product" style={{ color: plum }}>Fix a product</a> or the Hide button on the shop page.</p>
    {err && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{err}</p>}
    {!data && !err && <p>Checking…</p>}
    {data && <>
      <p style={{ fontSize: 18 }}><b>{data.noPhotos.length}</b> of {data.total} products have no photos.
        {" "}{data.withPhotos} have photos{data.notTriedYet ? `, ${data.notTriedYet} haven't been checked yet` : ""}.</p>
      <ul style={{ lineHeight: 1.8 }}>{data.noPhotos.map(r => <li key={r.blueprintId}>{r.title} <span style={{ color: "#777", fontSize: 13 }}>(tried {r.tries}×)</span></li>)}</ul>
    </>}
  </main>;
}
