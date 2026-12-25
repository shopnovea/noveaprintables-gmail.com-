"use client";
import { useEffect, useState } from "react";
import { WANT_OPTIONS, cleanWant, type Want } from "../../lib/free-pages-options";
const plum = "#652C46";
const WELCOME_SHOWN = true;
export default function FreePagesForm({ want: initial = ["coloring"], compact = false, ids }: { want?: Want[]; compact?: boolean; ids?: string[] }) {
  const [want, setWant] = useState<Want[]>(initial);
  // Coming from Activity Center, Calendars…: start with that kind ticked.
  useEffect(() => { if (compact) return; const w = new URLSearchParams(window.location.search).get("want"); if (w) setWant(cleanWant(w)); }, [compact]);
  const [email, setEmail] = useState(""), [news, setNews] = useState(false), [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle"), [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!want.length) { setState("error"); setMsg("Please pick at least one kind of printable."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setState("error"); setMsg("Please enter a valid email address."); return; }
    setState("sending"); setMsg("");
    try {
      const r = await fetch("/api/free-pages/request", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newsletter: news, website: hp, want, ids }) });
      const j = await r.json().catch(() => ({})) as { error?: string };
      if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
      setState("sent");
    } catch (err) { setState("error"); setMsg(err instanceof Error ? err.message : "Something went wrong."); }
  }
  if (state === "sent") return <div role="status" style={{ background: "#EEF6EF", border: "1px solid #4F8A5E", borderRadius: 12, padding: 16, maxWidth: 520, margin: "0 auto" }}>
    <b style={{ color: "#2F5E3B" }}>Check your inbox!</b> We sent your download link to <b>{email}</b>. It can take a minute, so check your spam folder too.
    {WELCOME_SHOWN && <p style={{ margin: "10px 0 0" }}>🎁 <b>Bonus:</b> make a gift from any page, and your first order is <b>10% off</b> eligible items, automatically at checkout.</p>}
    <div style={{ marginTop: 10 }}><button type="button" onClick={() => setState("idle")} style={{ background: "none", border: "none", color: plum,
      fontWeight: 700, textDecoration: "underline", cursor: "pointer", fontSize: 15 }}>Want something else too? Pick again</button></div></div>;
  return <form onSubmit={submit} noValidate style={{ maxWidth: 560, margin: "0 auto" }}>
    {!compact && <fieldset style={{ border: 0, padding: 0, margin: "0 0 12px" }}>
      <legend style={{ fontWeight: 700, fontSize: 15, margin: "0 auto 8px", textAlign: "center" }}>What would you like?</legend>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {WANT_OPTIONS.map(o => { const on = want.includes(o.id);
          return <label key={o.id} style={{ display: "flex", alignItems: "center", gap: 6, border: `2px solid ${on ? plum : "#E3D6DC"}`, background: on ? "#FBF4F7" : "#fff",
            borderRadius: 22, padding: "8px 14px", fontSize: 14, fontWeight: 700, color: plum, cursor: "pointer" }}>
            <input type="checkbox" checked={on} onChange={e => { setWant(w => e.target.checked ? [...w, o.id] : w.filter(x => x !== o.id)); if (state === "error") setState("idle"); }} />
            {o.label} <span style={{ fontWeight: 400, color: "#6b5a62" }}>({o.detail})</span></label>; })}
      </div>
    </fieldset>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <label htmlFor="fp-email" style={{ position: "absolute", left: -9999 }}>Email address</label>
      <input id="fp-email" type="email" autoComplete="email" required value={email} onChange={e => { setEmail(e.target.value); if (state === "error") setState("idle"); }}
        placeholder="Your email address" style={{ flex: "1 1 240px", fontSize: 17, padding: "12px 14px", border: "2px solid #b9a2af", borderRadius: 10 }} />
      <button type="submit" disabled={state === "sending"} style={{ background: plum, color: "#fff", border: "none", borderRadius: 10,
        padding: "12px 20px", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>{state === "sending" ? "Sending…" : "Send my free printables"}</button>
    </div>
    <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={e => setHp(e.target.value)} name="website"
      style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
    <label style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", fontSize: 14, marginTop: 10 }}>
      <input type="checkbox" checked={news} onChange={e => setNews(e.target.checked)} /> Also send me new pages and gift ideas (unsubscribe anytime)
    </label>
    {state === "error" && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700, margin: "8px 0 0" }}>{msg}</p>}
  </form>;
}
