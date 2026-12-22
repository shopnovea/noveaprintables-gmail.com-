"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { BULK_MIN, bulkEach, bulkPct, money } from "../../lib/bulk-pricing";

const plum = "#652C46";
const box: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #CDBFC5", borderRadius: 10, fontSize: 16, fontFamily: "inherit" };
const label: React.CSSProperties = { display: "block", fontWeight: 700, margin: "14px 0 6px" };

export default function BulkRequestForm() {
  const q = useSearchParams();
  const fromTool = !!q.get("product");
  const priceCents = Math.round(Number(q.get("price")) || 0);
  const [f, setF] = useState({ name: "", email: "", phone: "", product: q.get("product") ?? "", option: q.get("option") ?? "", sizes: "", needBy: "", notes: "", website: "" });
  const [qty, setQty] = useState(BULK_MIN);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const valid = priceCents >= 99 && priceCents <= 100000;
  const each = valid ? bulkEach(priceCents, qty) : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    const base = { ...f, qty, variant: q.get("variant") ?? "", priceCents: valid ? priceCents : 0, fileType: file?.type ?? "", fileSize: file?.size ?? 0 };
    try {
      const call = async (stage: string, extra: object = {}) => {
        const r = await fetch("/api/bulk-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, ...extra, stage }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || d.success !== true) throw Error(d.error || "Something went wrong. Please try again.");
        return d as { id: string; path?: string; token?: string };
      };
      const init = await call("init");
      if (file && init.path && init.token) {
        const { error: up } = await supabase.storage.from("bulk-requests").uploadToSignedUrl(init.path, init.token, file, { contentType: file.type });
        if (up) throw Error("The design upload didn't finish. Please try again.");
      }
      await call("finalize", { id: init.id });
      setDone(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  if (done) return <div role="status" style={{ background: "#EEF7F0", border: "1px solid #B9DCC3", borderRadius: 14, padding: 20 }}>
    <h2 style={{ fontFamily: "Georgia, serif", color: "#1F6B3A", margin: "0 0 6px" }}>Thank you! We got your request.</h2>
    <p style={{ margin: 0, lineHeight: 1.6 }}>We&apos;ll email you a confirmed quote within 2 business days. Nothing has been charged.</p></div>;

  return <form onSubmit={submit} style={{ background: "#fff", border: "1px solid #EADDE3", borderRadius: 16, padding: "8px 20px 22px" }}>
    <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 24 }}>Request a bulk quote</h2>
    <label style={label}>Product<input style={box} value={f.product} onChange={set("product")} required maxLength={160} placeholder="e.g. Ladies Competitor Tee, 11oz mug" readOnly={fromTool} /></label>
    {f.option && <p style={{ margin: "6px 0 0", fontSize: 14 }}>Option you picked: <b>{f.option}</b></p>}
    <label style={label}>How many?
      <input style={{ ...box, maxWidth: 160 }} type="number" min={BULK_MIN} max={5000} value={qty} onChange={e => setQty(Math.max(0, Math.floor(Number(e.target.value) || 0)))} required /></label>
    {valid && qty >= BULK_MIN && <div style={{ background: "#FAF6F8", borderRadius: 12, padding: "12px 14px", margin: "10px 0 0" }}>
      <b style={{ color: plum }}>Estimate: {money(each)} each · {money(each * qty)} total</b>
      <span style={{ display: "block", fontSize: 14, marginTop: 4 }}>{bulkPct(qty)}% off the regular {money(priceCents)}{qty < 25 ? " · order 25+ for 10% off" : ""}. Free U.S. shipping included. Final price confirmed by email.</span></div>}
    <label style={label}>Sizes and colors <span style={{ fontWeight: 400 }}>(for clothing, e.g. 4 S, 6 M, 2 L — all black)</span><textarea style={{ ...box, minHeight: 60 }} value={f.sizes} onChange={set("sizes")} maxLength={600} /></label>
    <label style={label}>Your design <span style={{ fontWeight: 400 }}>(optional: PNG, JPG or PDF up to 35 MB. You can also describe it below.)</span>
      <input style={{ ...box, padding: 9 }} type="file" accept="image/png,image/jpeg,application/pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
    <label style={label}>Need it by <span style={{ fontWeight: 400 }}>(optional)</span><input style={{ ...box, maxWidth: 220 }} type="date" value={f.needBy} onChange={set("needBy")} /></label>
    <label style={label}>Anything else? <span style={{ fontWeight: 400 }}>(names, wording, event)</span><textarea style={{ ...box, minHeight: 70 }} value={f.notes} onChange={set("notes")} maxLength={1500} /></label>
    <label style={label}>Your name<input style={box} value={f.name} onChange={set("name")} required maxLength={100} autoComplete="name" /></label>
    <label style={label}>Email<input style={box} type="email" value={f.email} onChange={set("email")} required maxLength={200} autoComplete="email" /></label>
    <label style={label}>Phone <span style={{ fontWeight: 400 }}>(optional)</span><input style={box} type="tel" value={f.phone} onChange={set("phone")} maxLength={40} autoComplete="tel" /></label>
    <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    <button type="submit" disabled={busy || qty < BULK_MIN} style={{ marginTop: 18, background: plum, color: "#fff", border: 0, borderRadius: 24, padding: "14px 26px", fontSize: 17, fontWeight: 700, cursor: "pointer", opacity: busy || qty < BULK_MIN ? .7 : 1 }}>
      {busy ? "Sending…" : "Send my request"}</button>
    <p style={{ fontSize: 13, color: "#604f55", margin: "10px 0 0" }}>No payment now. We&apos;ll confirm the price before anything is charged.</p>
  </form>;
}
