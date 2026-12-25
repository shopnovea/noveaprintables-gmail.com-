"use client";

import { useEffect, useState, type ReactNode } from "react";
import { FREE_PRINTABLES, groupsOf, cleanPreviewUrl, type FreePrintable } from "../lib/free-printables";
import FreePagesForm from "./free-coloring-pages/FreePagesForm";
import type { Want } from "../lib/free-pages-options";

/** Browse page for free printables (owner, 12/21: "no printables for sale").
 * Shows previews; the PDFs come by emailed link from /free-coloring-pages.
 * ?collection=<group id> opens one group (old links keep working). */
const plum = "#652C46";
/** Owner 12/25: every free page links to the others and to online coloring. */
const OTHER_PAGES: { href: string; label: string; sections: FreePrintable["section"][] }[] = [
  { href: "/coloring-pages", label: "Coloring pages", sections: ["coloring"] },
  { href: "/activity-center", label: "Activities", sections: ["activities"] },
  { href: "/cursive-writing-practice", label: "Cursive", sections: ["cursive"] },
  { href: "/calendars", label: "2027 calendars", sections: ["calendars"] },
];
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
  const [picks, setPicks] = useState<string[]>([]);
  const [sendPicks, setSendPicks] = useState(false);
  const togglePick = (id: string) => setPicks(c => c.includes(id) ? c.filter(x => x !== id) : c.length >= 40 ? c : [...c, id]);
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
      <p style={{ fontSize: 17, margin: "0 auto 8px", maxWidth: 660 }}>{intro}</p>
      <p style={{ fontSize: 15, margin: "0 auto 4px", color: "#6b5a62" }}>Tap a sheet to see it up close. Tap <b>+ Pick</b> on the ones you want, and we&apos;ll email them to you free.</p>
      {extra}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginTop: 14 }}>
        <a href="/creative-studio/gallery" style={{ background: plum, color: "#fff", borderRadius: 24, padding: "10px 18px", fontWeight: 700, fontSize: 14, textDecoration: "none" }}>🎨 Get more: color online</a>
        {OTHER_PAGES.filter(o => !o.sections.every(x => sections.includes(x))).map(o =>
          <a key={o.href} href={o.href} style={{ border: `2px solid ${plum}`, color: plum, borderRadius: 24, padding: "8px 16px", fontWeight: 700, fontSize: 14, textDecoration: "none", background: "#fff" }}>{o.label}</a>)}
      </div>
    </section>
    {groups.length > 1 && <nav aria-label="Collections" style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginBottom: 22 }}>
      {chip("all", "All")}{groups.map(g => chip(g.id, g.name))}
    </nav>}
    <section aria-label={title} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,250px),1fr))", gap: 18 }}>
      {items.map((p, k) => { const on = picks.includes(p.id); return <div key={p.id} style={{ position: "relative" }}>
        <button type="button" onClick={() => togglePick(p.id)} aria-pressed={on} aria-label={(on ? "Unpick " : "Pick ") + p.name}
          style={{ position: "absolute", top: 8, right: 8, zIndex: 2, border: `2px solid ${plum}`, background: on ? plum : "#fff", color: on ? "#fff" : plum,
            borderRadius: 16, padding: "3px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{on ? "✓ Picked" : "+ Pick"}</button>
        <button type="button" onClick={() => setOpen(k)} aria-label={`View ${p.name}`} style={{ color: "#3a2a31", cursor: "pointer", font: "inherit", width: "100%", height: "100%",
        border: on ? `2px solid ${plum}` : "1px solid #eadde3", borderRadius: 12, padding: 10, background: "#fff", textAlign: "center", display: "flex", flexDirection: "column", gap: 6 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cleanPreviewUrl(p.id) || p.image} onError={e => { const im = e.currentTarget; if (!im.dataset.fb) { im.dataset.fb = "1"; im.src = p.image; } }} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "contain", background: "#fff" }} />
        <span style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 16, lineHeight: 1.25 }}>{p.name}</span>
        {p.note && <span style={{ fontSize: 13, color: "#6b5a62" }}>{p.note}</span>}
      </button></div>; })}
    </section>
    {open !== null && items[open] && (() => { const p = items[open]; return (
      <div role="dialog" aria-modal="true" aria-label={p.name} onClick={() => setOpen(null)}
        style={{ position: "fixed", inset: 0, background: "rgba(43,29,35,.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
        <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, width: "min(980px,100%)", maxHeight: "96vh", overflow: "auto",
          display: "flex", flexWrap: "wrap", gap: 18, padding: 18, position: "relative" }}>
          <button type="button" onClick={() => setOpen(null)} aria-label="Close" style={{ position: "absolute", top: 8, right: 10, border: "none", background: "none", fontSize: 28, cursor: "pointer", color: plum }}>×</button>
          <div style={{ flex: "1 1 340px", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ position: "relative", width: "100%", display: "flex", justifyContent: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={p.id} src={cleanPreviewUrl(p.id) || p.image} onError={e => { const im = e.currentTarget; if (!im.dataset.fb) { im.dataset.fb = "1"; im.src = p.image; } }} alt={`${p.name} preview`}
                style={{ width: "100%", maxHeight: "min(72vh, 60svh)", objectFit: "contain", border: "1px solid #eadde3", borderRadius: 8, background: "#fff" }} />
              <button type="button" onClick={() => setOpen((open - 1 + items.length) % items.length)} aria-label="Previous sheet" style={{ ...{ position: "absolute", top: "50%", transform: "translateY(-50%)", width: 48, height: 48, borderRadius: "50%", border: "none", background: plum, color: "#fff", fontSize: 28, lineHeight: "44px", cursor: "pointer", boxShadow: "0 2px 8px #0003" }, left: 6 }}>‹</button>
              <button type="button" onClick={() => setOpen((open + 1) % items.length)} aria-label="Next sheet" style={{ ...{ position: "absolute", top: "50%", transform: "translateY(-50%)", width: 48, height: 48, borderRadius: "50%", border: "none", background: plum, color: "#fff", fontSize: 28, lineHeight: "44px", cursor: "pointer", boxShadow: "0 2px 8px #0003" }, right: 6 }}>›</button>
            </div>
            <span style={{ fontSize: 13, color: "#6b5a62" }}>{open + 1} of {items.length}</span>
          </div>
          <div style={{ flex: "1 1 260px", minWidth: 0, display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
            <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: 0, fontSize: 26 }}>{p.name}</h2>
            <span style={{ fontSize: 14, color: "#6b5a62" }}>{p.groupName}</span>
            <button type="button" onClick={() => togglePick(p.id)} aria-pressed={picks.includes(p.id)} style={{ alignSelf: "flex-start", border: `2px solid ${plum}`,
              background: picks.includes(p.id) ? plum : "#fff", color: picks.includes(p.id) ? "#fff" : plum, borderRadius: 24, padding: "9px 18px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
              {picks.includes(p.id) ? "✓ Picked" : "+ Add to my picks"}</button>
            {askEmail ? <FreePagesForm key={p.id} want={[p.section as Want]} ids={picks.includes(p.id) ? picks : [...picks, p.id]} compact /> :
              <button type="button" onClick={() => setAskEmail(true)} style={{ alignSelf: "flex-start", background: plum, color: "#fff", border: "none", borderRadius: 24,
                padding: "11px 20px", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>{picks.length && !(picks.length === 1 && picks[0] === p.id) ? `Download free (${picks.includes(p.id) ? picks.length : picks.length + 1})` : "Download free"}</button>}
          </div>
        </div>
      </div>); })()}
    {picks.length > 0 && open === null && <div role="region" aria-label="Your picks" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 900, background: "#fff",
      borderTop: `2px solid ${plum}`, boxShadow: "0 -4px 16px #0002", padding: "12px 16px" }}>
      {sendPicks
        ? <div style={{ maxWidth: 560, margin: "0 auto" }}>
            <p style={{ margin: "0 0 8px", textAlign: "center", fontWeight: 700 }}>Send my {picks.length} pick{picks.length === 1 ? "" : "s"}</p>
            <FreePagesForm key={picks.join(",")} want={[...new Set(FREE_PRINTABLES.filter(p => picks.includes(p.id)).map(p => p.section))] as Want[]} ids={picks} compact />
            <p style={{ textAlign: "center", margin: "6px 0 0" }}><button type="button" onClick={() => setSendPicks(false)} style={{ background: "none", border: "none", color: plum, textDecoration: "underline", fontWeight: 700, cursor: "pointer" }}>Back</button></p>
          </div>
        : <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "center" }}>
            <b>{picks.length} picked</b>
            <button type="button" onClick={() => setSendPicks(true)} style={{ background: plum, color: "#fff", border: "none", borderRadius: 24, padding: "11px 20px", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>Get my picks free by email</button>
            <button type="button" onClick={() => { setPicks([]); setSendPicks(false); }} style={{ background: "none", border: "none", color: plum, textDecoration: "underline", fontWeight: 700, cursor: "pointer" }}>Clear</button>
          </div>}
    </div>}
    <p style={{ textAlign: "center", fontSize: 13, color: "#6b5a62", marginTop: 24, marginBottom: picks.length ? 90 : 0 }}>Tap + Pick on the ones you want and we&apos;ll email you a download link. Your PDFs are ready to print. Free for personal use.</p>
  </main>;
}
