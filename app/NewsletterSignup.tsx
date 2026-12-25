"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";

/** Small site-wide newsletter sign-up shown above the footer links. */
const WELCOME_SHOWN = true;
export default function NewsletterSignup({ inline = false }: { inline?: boolean }) {
  const path = usePathname();
  const [email, setEmail] = useState(""), [hp, setHp] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle"), [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("busy"); setMsg("");
    try {
      const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, website: hp }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setState("error"); setMsg(j.error || "Please try again."); return; }
      setState("done");
    } catch { setState("error"); setMsg("Please try again."); }
  }
  // The home page shows it above its own footer (owner 12/24); skip the bottom copy there.
  if (!inline && path === "/") return null;
  return (
    <section aria-label="Newsletter sign-up" style={{ borderTop: "1px solid #E6E1DD", background: "#FAF6F8", padding: "22px 16px", textAlign: "center", color: "#2B1D23" }}>
      <h2 style={{ fontFamily: "Georgia, serif", color: "#652C46", fontSize: 21, margin: "0 0 4px" }}>Join our newsletter</h2>
      <p style={{ margin: "0 0 12px", fontSize: 15 }}>New coloring pages, gift ideas and seasonal printables. Unsubscribe anytime.</p>
      {state === "done" ? (
        <p role="status" style={{ fontWeight: 700, color: "#652C46", margin: 0 }}>Thank you! You&apos;re on the list. 💜{WELCOME_SHOWN&&<><br/><span style={{fontWeight:400,color:"#2B1D23"}}>🎁 Your first order is 10% off on eligible items, taken off automatically at checkout.</span></>}</p>
      ) : (
        <form onSubmit={submit} style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
          <label htmlFor="nl-email" style={{ position: "absolute", left: -9999 }}>Email address</label>
          <input id="nl-email" type="email" required placeholder="Your email" value={email} onChange={e => setEmail(e.target.value)}
            style={{ padding: "10px 14px", border: "1px solid #D9C7CF", borderRadius: 24, fontSize: 15, width: 260, maxWidth: "100%" }} />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={e => setHp(e.target.value)} name="website" style={{ position: "absolute", left: -9999 }} />
          <button type="submit" disabled={state === "busy"}
            style={{ padding: "10px 20px", border: 0, borderRadius: 24, background: "#652C46", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>
            {state === "busy" ? "Joining…" : "Join"}
          </button>
        </form>
      )}
      {state === "error" && <p role="alert" style={{ color: "#A1263B", margin: "8px 0 0", fontSize: 14 }}>{msg}</p>}
    </section>
  );
}
