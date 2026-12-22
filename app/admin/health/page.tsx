"use client";
import { useState } from "react";
import { supabase } from "../../../lib/supabase";

/** One-button site check (owner, 12/21). Everything here only LOOKS: it never
 * changes prices, products, orders, Printify, Stripe or emails. */
type Row = { name: string; state: "ok" | "warn" | "bad"; detail: string };
type Option = { option: string; priceCents: number; profitCents: number };
const BENCHMARK = 500;
async function ownerPost(path: string, json: unknown) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw Error("Sign in to NOVÉA Management first.");
  const r = await fetch(path, { method: "POST", cache: "no-store", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(json) });
  const body = await r.json().catch(() => ({})) as Record<string, unknown>;
  if (!r.ok) throw Error(String(body.error ?? "HTTP " + r.status));
  return body;
}
const TOUR: Array<[string, string, string]> = [
  ["Home page", "/", "\"Color it. Make it yours. Gift it.\", coloring pages, free printables sign-up, prices with \"From\"."],
  ["Free printables sign-up", "/free-coloring-pages", "Pick coloring, activities, cursive or calendars; email gets a download link."],
  ["Coloring Pages (free)", "/coloring-pages", "All free, collections, clean previews."],
  ["Activity Center (free)", "/activity-center", "Activities and cursive, all free."],
  ["Calendars (free)", "/calendars", "Five 2027 calendars, free by email."],
  ["Coloring gallery", "/creative-studio/gallery", "All online coloring pages (Valentine's first); tap one to open the coloring window."],
  ["Coloring window", "/creative-studio/color?design=woodland-fox", "Fill, brush S–XL, eraser, undo, see-through/white, Put it on a gift."],
  ["Shop", "/creative-studio/products", "Color circles and size buttons; your Hide/Make first buttons."],
  ["Product tool", "/creative-studio/products", "Pick a product, then Color a NOVÉA design / Upload / Add text, safe line, preview stays in view."],
  ["Submit your art (artists)", "/artists", "Artists upload line art, tick 3 boxes and sign; you get an email; they get a copy of the agreement."],
  ["Bulk orders", "/bulk-orders", "Customers ask for 10+ with an estimate (5% off 10+, 10% off 25+); you get an email and confirm the price."],
  ["Bulk order requests", "/admin/bulk-requests", "Look-only list of bulk requests with the estimate shown and any design file."],
  ["Artist submissions", "/admin/artists", "Look-only list of what artists sent, with their signed agreement version."],
  ["Artist earnings", "/admin/artist-earnings", "Look-only: what you owe each artist for a quarter (5% per item, at least $1)."],
  ["Store checks", "/admin/checks", "Low profits, back/sleeve prints, new Printify products, sign-ups."],
  ["Fix a product / change prices", "/admin/fix-product", "See and change one product's prices (never below $5 profit)."],
  ["Clean preview pictures", "/admin/clean-previews", "Makes watermark-free previews; should say All done."],
];
const ICON = { ok: "✅", warn: "⚠️", bad: "❌" } as const;
const COLOR = { ok: "#EEF6EF", warn: "#FFF7E0", bad: "#FDECEF" } as const;

export default function SiteCheck() {
  const [groups, setGroups] = useState<Array<{ title: string; rows: Row[] }>>([]);
  const [busy, setBusy] = useState(false), [note, setNote] = useState("");
  async function run() {
    setBusy(true); setGroups([]);
    const add = (title: string, rows: Row[]) => setGroups(g => [...g, { title, rows }]);
    for (const [part, title] of [["basics", "Connections"], ["orders", "Orders"], ["files", "Free printables"]] as const) {
      setNote("Checking " + title.toLowerCase() + "…");
      try { const r = await ownerPost("/api/admin/health", { part }) as { rows: Row[] }; add(title, r.rows); }
      catch (e) { add(title, [{ name: title, state: "warn", detail: e instanceof Error ? e.message : "Check failed." }]); }
    }
    // Profit check: same as Store checks → Find low profits.
    try {
      const { titles } = await ownerPost("/api/admin/price-tool", { action: "list" }) as { titles?: string[] };
      const list = [...(titles ?? [])], total = list.length, low: string[] = [], failed: string[] = []; let done = 0;
      const worker = async () => { for (;;) { const t = list.shift(); if (!t) return;
        try { const v = await ownerPost("/api/admin/price-tool", { action: "load", title: t }) as { options?: Option[] };
          const under = (v.options ?? []).filter(o => o.profitCents < BENCHMARK);
          if (under.length) low.push(`${t} (${under.length} option${under.length > 1 ? "s" : ""})`);
        } catch { failed.push(t); }
        setNote(`Checking prices… ${++done} of ${total} products`); } };
      await Promise.all([worker(), worker(), worker()]);
      add("Prices", [
        low.length ? { name: "Profit under $5", state: "bad", detail: low.join(" · ") + ". Fix them in Fix a product / change prices." }
          : { name: "Profit under $5", state: "ok", detail: `All ${done - failed.length} products make $5 or more on every option.` },
        ...(failed.length ? [{ name: "Prices not checked", state: "warn" as const, detail: failed.slice(0, 10).join(", ") + (failed.length > 10 ? "…" : "") }] : []),
      ]);
    } catch (e) { add("Prices", [{ name: "Profit check", state: "warn", detail: e instanceof Error ? e.message : "Check failed." }]); }
    setNote("Done. Nothing was changed."); setBusy(false);
  }
  const all = groups.flatMap(g => g.rows);
  return <main style={{ maxWidth: 820, margin: "30px auto", padding: "0 16px", fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <a href="/admin">← NOVÉA Management</a>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>Site check</h1>
    <p style={{ background: "#EEF6EF", border: "1px solid #4F8A5E", borderRadius: 10, padding: 12 }}>
      One button checks everything: connections, orders, free printables and prices. It <b>only looks</b>. It never changes prices, products, orders, Printify, payments or emails. Run it anytime.</p>
    <button type="button" disabled={busy} onClick={() => void run()} style={{ background: "#652C46", color: "#fff", border: "none", borderRadius: 10, padding: "13px 22px", fontWeight: 700, fontSize: 16, cursor: busy ? "wait" : "pointer" }}>
      {busy ? "Checking…" : "Run all checks"}</button>
    {note && <p role="status" style={{ fontWeight: 700 }}>{note}</p>}
    {!busy && all.length > 0 && <p style={{ fontSize: 18 }}>{all.some(r => r.state === "bad") ? "❌ Something needs your attention below." : all.some(r => r.state === "warn") ? "⚠️ Mostly good: a few things to look at." : "✅ Everything looks good."}</p>}
    {/* Everything built for the owner, with what to look for (owner, 12/21:
        "all the things you provided for me"). Links only: nothing changes. */}
    <details style={{ marginTop: 18, background: "#FBF8F9", border: "1px solid #E3D6DC", borderRadius: 12, padding: "10px 14px" }}>
      <summary style={{ fontWeight: 700, color: "#652C46", cursor: "pointer" }}>Your tools and pages: open each to look it over</summary>
      <ul style={{ paddingLeft: 18, lineHeight: 1.6 }}>
        {TOUR.map(([label, href, what]) => <li key={href}><a href={href} target="_blank" rel="noopener noreferrer" style={{ color: "#652C46", fontWeight: 700 }}>{label}</a> · {what}</li>)}
      </ul>
    </details>
    {groups.map(g => <section key={g.title} style={{ marginTop: 18 }}>
      <h2 style={{ fontSize: 19, color: "#652C46", margin: "0 0 8px" }}>{g.title}</h2>
      {g.rows.map(r => <div key={r.name} style={{ background: COLOR[r.state], borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
        <b>{ICON[r.state]} {r.name}</b><div style={{ fontSize: 14, marginTop: 3 }}>{r.detail}</div></div>)}
    </section>)}
  </main>;
}
