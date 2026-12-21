"use client";
import { useState } from "react";
const plum = "#652C46";
export default function FreePagesForm() {
  const [email, setEmail] = useState(""), [news, setNews] = useState(false), [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle"), [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setState("error"); setMsg("Please enter a valid email address."); return; }
    setState("sending"); setMsg("");
    try {
      const r = await fetch("/api/free-pages/request", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newsletter: news, website: hp }) });
      const j = await r.json().catch(() => ({})) as { error?: string };
      if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
      setState("sent");
    } catch (err) { setState("error"); setMsg(err instanceof Error ? err.message : "Something went wrong."); }
  }
  if (state === "sent") return <div role="status" style={{ background: "#EEF6EF", border: "1px solid #4F8A5E", borderRadius: 12, padding: 16, maxWidth: 520, margin: "0 auto" }}>
    <b style={{ color: "#2F5E3B" }}>Check your inbox!</b> We sent your download link to <b>{email}</b>. It can take a minute, so check your spam folder too.</div>;
  return <form onSubmit={submit} noValidate style={{ maxWidth: 520, margin: "0 auto" }}>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <label htmlFor="fp-email" style={{ position: "absolute", left: -9999 }}>Email address</label>
      <input id="fp-email" type="email" autoComplete="email" required value={email} onChange={e => { setEmail(e.target.value); if (state === "error") setState("idle"); }}
        placeholder="Your email address" style={{ flex: "1 1 240px", fontSize: 17, padding: "12px 14px", border: "2px solid #b9a2af", borderRadius: 10 }} />
      <button type="submit" disabled={state === "sending"} style={{ background: plum, color: "#fff", border: "none", borderRadius: 10,
        padding: "12px 20px", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>{state === "sending" ? "Sending…" : "Send my free pages"}</button>
    </div>
    <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={e => setHp(e.target.value)} name="website"
      style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
    <label style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", fontSize: 14, marginTop: 10 }}>
      <input type="checkbox" checked={news} onChange={e => setNews(e.target.checked)} /> Also send me new pages and gift ideas (unsubscribe anytime)
    </label>
    {state === "error" && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700, margin: "8px 0 0" }}>{msg}</p>}
  </form>;
}
