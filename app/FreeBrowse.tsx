"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { FREE_PRINTABLES, groupsOf, cleanPreviewUrl, type FreePrintable } from "../lib/free-printables";
import FreePagesForm from "./free-coloring-pages/FreePagesForm";
import type { Want } from "../lib/free-pages-options";

/** Browse page for free printables (owner, 12/21: "no printables for sale").
 * Shows previews; the PDFs come by emailed link from /free-coloring-pages.
 * ?collection=<group id> opens one group (old links keep working). */
const plum = "#652C46";
export default function FreeBrowse({ sections, title, intro, extra }: {
  sections: FreePrintable["section"][]; title: string; intro: string; extra?: ReactNode }) {
  const groups = sections.flatMap(s => groupsOf(s));
  const [group, setGroup] = useState("all");
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("collection");
    if (c && groups.some(g => g.id === c)) setGroup(c);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [open, setOpen] = useState<number | null>(null);
  const [askEmail, setAskEmail] = useState(false);
  useEffect(() => { setAskEmail(false); }, [open]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen(o => o === null ? o : (o + 1) % items.length);
      if (e.key === "ArrowLeft") setOpen(o => o === null ? o : (o - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  });
  const items = FREE_PRINTABLES.filter(p => sections.includes(p.section) && (group === "all" || p.group === group));
  const chip = (id: string, label: string) => <button key={id} type="button" onClick={() => setGroup(id)} aria-pressed={group === id}
    style={{ border: `2px solid ${group === id ? plum : "#E3D6DC"}`, background: group === id ? plum : "#fff", color: group === id ? "#fff" : plum,
      borderRadius: 22, padding: "9px 16px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{label}</button>;
  return <main style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 16px 60px", color: "#3a2a31", fontFamily: "Arial, sans-serif" }}>
    <section style={{ textAlign: "center", marginBottom: 22 }}>
      <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 38, margin: "0 0 8px" }}>{title}</h1>
      <p style={{ fontSize: 17, margin: "0 auto 16px", maxWidth: 660 }}>{intro}</p>
      <Link href={"/free-coloring-pages?want=" + sections.join(",")} style={{ display: "inline-block", background: plum, color: "#fff", padding: "13px 24px", borderRadius: 26, fontWeight: 700, textDecoration: "none" }}>
        🎁 Get them free by email</Link>
      {extra}
    </section>
    {groups.length > 1 && <nav aria-label="Collections" style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginBottom: 22 }}>
      {chip("all", "All")}{groups.map(g => chip(g.id, g.name))}
    </nav>}
    <section aria-label={title} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 14 }}>
      {items.map((p, k) => <button type="button" key={p.id} onClick={() => setOpen(k)} aria-label={`View ${p.name}`} style={{ color: "#3a2a31", cursor: "pointer", font: "inherit",
        border: "1px solid #eadde3", borderRadius: 12, padding: 10, background: "#fff", textAlign: "center", display: "flex", flexDirection: "column", gap: 6 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cleanPreviewUrl(p.id) || p.image} onError={e => { const im = e.currentTarget; if (!im.dataset.fb) { im.dataset.fb = "1"; im.src = p.image; } }} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "contain", background: "#fff" }} />
        <span style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</span>
        {groups.length > 1 && <span style={{ fontSize: 12, color: "#6b5a62" }}>{p.groupName}</span>}
        <span style={{ color: "#2F6B3E", fontWeight: 700, fontSize: 13 }}>Tap to see it</span>
      </button>)}
    </section>
    {open !== null && items[open] && (() => { const p = items[open]; return (
      <div role="dialog" aria-modal="true" aria-label={p.name} onClick={() => setOpen(null)}
        style={{ position: "fixed", inset: 0, background: "rgba(43,29,35,.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
        <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, width: "min(980px,100%)", maxHeight: "96vh", overflow: "auto",
          display: "flex", flexWrap: "wrap", gap: 18, padding: 18, position: "relative" }}>
          <button type="button" onClick={() => setOpen(null)} aria-label="Close" style={{ position: "absolute", top: 8, right: 10, border: "none", background: "none", fontSize: 28, cursor: "pointer", color: plum }}>×</button>
          <div style={{ flex: "1 1 340px", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cleanPreviewUrl(p.id) || p.image} onError={e => { const im = e.currentTarget; if (!im.dataset.fb) { im.dataset.fb = "1"; im.src = p.image; } }} alt={`${p.name} preview`}
              style={{ width: "100%", maxHeight: "72vh", objectFit: "contain", border: "1px solid #eadde3", borderRadius: 8, background: "#fff" }} />
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <button type="button" onClick={() => setOpen((open - 1 + items.length) % items.length)} aria-label="Previous" style={{ border: "1px solid #E3D6DC", background: "#fff", borderRadius: 20, padding: "6px 14px", cursor: "pointer", color: plum, fontWeight: 700 }}>‹ Prev</button>
              <span style={{ fontSize: 13, color: "#6b5a62" }}>{open + 1} of {items.length}</span>
              <button type="button" onClick={() => setOpen((open + 1) % items.length)} aria-label="Next" style={{ border: "1px solid #E3D6DC", background: "#fff", borderRadius: 20, padding: "6px 14px", cursor: "pointer", color: plum, fontWeight: 700 }}>Next ›</button>
            </div>
          </div>
          <div style={{ flex: "1 1 260px", minWidth: 0, display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
            <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: 0, fontSize: 26 }}>{p.name}</h2>
            <span style={{ fontSize: 14, color: "#6b5a62" }}>{p.groupName}</span>
            {askEmail ? <FreePagesForm key={p.section} want={[p.section as Want]} /> :
              <button type="button" onClick={() => setAskEmail(true)} style={{ alignSelf: "flex-start", background: plum, color: "#fff", border: "none", borderRadius: 24,
                padding: "11px 20px", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>Download free</button>}
          </div>
        </div>
      </div>); })()}
    <p style={{ textAlign: "center", fontSize: 13, color: "#6b5a62", marginTop: 24 }}>Pick what you want and we&apos;ll email you a download link. Your PDFs are ready to print. Free for personal use.</p>
  </main>;
}
