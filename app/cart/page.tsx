"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { readCart, setQuantity, removeFromCart, CART_EVENT, MAX_QTY, type CartItem } from "../../lib/cart-store";

const money = (c: number) => "$" + (c / 100).toFixed(2);
const plum = "#652C46";

/** Cart page (owner 12/25). Prices are re-checked on the server at checkout. */
export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [problemType, setProblemType] = useState("");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [cancelled, setCancelled] = useState(false);
  // Owner-only practice run with a Stripe test card: /cart?test=1 (server checks it is the owner).
  const [ownerTest, setOwnerTest] = useState(false);
  // Owner 12/31: family code = family price (checked on the server).
  const [showCode, setShowCode] = useState(false);
  const [familyCode, setFamilyCode] = useState("");

  useEffect(() => {
    const update = () => { setItems(readCart()); setLoaded(true); };
    update();
    window.addEventListener(CART_EVENT, update);
    window.addEventListener("storage", update);
    const q = new URLSearchParams(window.location.search);
    setCancelled(q.get("checkout") === "cancelled");
    setOwnerTest(q.get("test") === "1");
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session?.user));
    return () => { window.removeEventListener(CART_EVENT, update); window.removeEventListener("storage", update); };
  }, []);

  // Owner practice items only check out in test mode, and real items only for real.
  const payable = items.filter(i => !!i.test === ownerTest);
  const subtotal = payable.reduce((t, i) => t + i.priceCents * i.quantity, 0);
  const count = payable.reduce((t, i) => t + i.quantity, 0);

  async function checkout() {
    if (busy || !payable.length) return;
    setBusy(true); setError(""); setProblemType("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setSignedIn(false); throw new Error("Please log in first, then come back to your cart."); }
      const response = await fetch("/api/cart-checkout", {
        method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
        body: JSON.stringify({ items: payable.map(i => ({ productType: i.productType, variantId: i.variantId,
          artworkId: i.artworkId, artworkHash: i.artworkHash, shippingMethod: i.shippingMethod, quantity: i.quantity })),
          ...(ownerTest ? { testCheckout: true } : {}), ...(familyCode.trim() ? { familyCode: familyCode.trim() } : {}) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success !== true || typeof data.url !== "string") {
        if (typeof data.productType === "string") setProblemType(data.productType);
        throw new Error(String(data.error ?? "Checkout couldn't start. Nothing was charged.").replace(/ \(Cart item: [^)]*\)$/, ""));
      }
      const url = new URL(data.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") throw new Error("Unexpected checkout address.");
      if (!ownerTest) try { window.localStorage.setItem("novea-cart-pending", String(Date.now())); } catch { /* ignore */ }
      window.location.assign(url.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout couldn't start. Nothing was charged.");
      setBusy(false);
    }
  }

  return <main style={{ maxWidth: 900, margin: "0 auto", padding: "30px 16px 60px", fontFamily: "Arial, sans-serif", color: "#3A2A30" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontWeight: "normal", fontSize: "clamp(28px,4vw,38px)", margin: "0 0 6px" }}>Your cart</h1>
    {ownerTest && <p role="status" style={{ background: "#E8F1EA", padding: "10px 14px", borderRadius: 10, fontWeight: 700 }}>Owner test mode: pay with Stripe&apos;s test card 4242 4242 4242 4242. No real charge, nothing is printed.</p>}
    {cancelled && <p role="status" style={{ background: "#FFF6E5", padding: "10px 14px", borderRadius: 10 }}>Checkout was cancelled. Nothing was charged, and your cart is still here.</p>}
    {loaded && !items.length && <div style={{ padding: "30px 0" }}>
      <p>Your cart is empty.</p>
      <a href="/creative-studio/products" style={{ display: "inline-block", background: plum, color: "#fff", padding: "12px 20px", borderRadius: 24, textDecoration: "none", fontWeight: 700 }}>Shop gifts</a>
    </div>}
    {items.length > 0 && <>
      <ul style={{ listStyle: "none", padding: 0, margin: "16px 0", display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((it, k) => <li key={it.productType + it.artworkHash} style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap",
          background: "#fff", border: "1px solid " + (problemType === it.productType ? "#B3261E" : "#E6DCE1"), borderRadius: 14, padding: 12 }}>
          <a href={it.editorHref} title="Change this design" style={{ position: "relative", width: 96, height: 96, flex: "0 0 96px", background: "#F4F1EE", borderRadius: 10, overflow: "hidden", display: "block" }}>
            {it.productImage && <img src={it.productImage} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
            {it.designThumb && <img src={it.designThumb} alt="Your design" style={{ position: "absolute", right: 4, bottom: 4, width: 42, height: 42,
              objectFit: "contain", background: "#fff", border: "1px solid #ddd", borderRadius: 6 }} />}
          </a>
          <div style={{ flex: "1 1 220px", minWidth: 0 }}>
            <a href={it.editorHref} style={{ color: plum, fontWeight: 700, textDecoration: "none" }}>{it.name}</a>
            <div style={{ fontSize: 14, color: "#6B5862" }}>{it.option}</div>
            <div style={{ fontSize: 14 }}>{money(it.priceCents)} each</div>
            {!!it.test !== ownerTest && <div style={{ fontSize: 13, color: "#6B5862", fontStyle: "italic" }}>{it.test ? "Owner test item: only checks out at /cart?test=1" : "Not included in this test checkout"}</div>}
            {problemType === it.productType && <div style={{ fontSize: 13, color: "#B3261E", fontWeight: 700 }}>This item needs attention (see below).</div>}
          </div>
          <label style={{ fontSize: 14 }}>Qty{" "}
            <select value={it.quantity} onChange={e => setQuantity(k, Number(e.target.value))} style={{ fontSize: 16, padding: "4px 8px" }}>
              {Array.from({ length: MAX_QTY }, (_, n) => n + 1).map(n => <option key={n} value={n}>{n}</option>)}
            </select></label>
          <div style={{ fontWeight: 700, minWidth: 70, textAlign: "right" }}>{money(it.priceCents * it.quantity)}</div>
          <a href={it.editorHref} style={{ color: plum, fontSize: 14 }}>Edit design</a>
          <button type="button" onClick={() => removeFromCart(k)} style={{ background: "none", border: 0, color: plum, textDecoration: "underline", cursor: "pointer", fontSize: 14 }}>Remove</button>
        </li>)}
      </ul>
      <div style={{ background: "#F4F1EE", borderRadius: 14, padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18 }}><span>Subtotal ({count} item{count === 1 ? "" : "s"})</span><b>{money(subtotal)}</b></div>
        <p style={{ fontSize: 14, margin: "8px 0 0", lineHeight: 1.5 }}>Basic U.S. shipping is included in each price. First order? 10% off eligible items is taken off on the
          payment page before you pay. Sales tax, if any, is shown there too. <a href="/shipping-policy" style={{ color: plum }}>Shipping details</a></p>
        <p style={{ fontSize: 13, margin: "6px 0 0", color: "#6B5862" }}>Each item is made and shipped on its own, so they may arrive separately. Rugs are bought on their own.</p>
        {showCode || familyCode ? <label style={{ display: "block", marginTop: 10, fontSize: 14 }}>Family code{" "}
          <input value={familyCode} onChange={e => setFamilyCode(e.target.value)} autoComplete="off" maxLength={40}
            style={{ fontSize: 16, padding: "6px 10px", border: "1px solid #C9B8C1", borderRadius: 8, width: 180 }} />
          <span style={{ display: "block", fontSize: 13, color: "#6B5862", marginTop: 4 }}>The family price shows on the payment page before you pay.</span></label>
          : <button type="button" onClick={() => setShowCode(true)} style={{ marginTop: 8, background: "none", border: 0, padding: 0, color: plum, textDecoration: "underline", cursor: "pointer", fontSize: 14 }}>Have a family code?</button>}
        {error && <p role="alert" style={{ color: "#B3261E", fontWeight: 700 }}>{error}</p>}
        {signedIn === false && <p style={{ fontSize: 14 }}><a href="/my-designs" style={{ color: plum, fontWeight: 700 }}>Log in</a> to check out. Your cart stays here.</p>}
        <button type="button" onClick={() => void checkout()} disabled={busy}
          style={{ marginTop: 10, width: "100%", minHeight: 50, background: plum, color: "#fff", border: 0, borderRadius: 26, fontSize: 17, fontWeight: 700, cursor: busy ? "wait" : "pointer", opacity: busy ? .7 : 1 }}>
          {busy ? "Checking your items…" : "Continue to Secure Checkout"}</button>
        <p style={{ fontSize: 13, textAlign: "center", margin: "8px 0 0" }}>Secure payment by Stripe. You&apos;re only charged if you finish paying.</p>
      </div>
      <p style={{ marginTop: 14 }}><a href="/creative-studio/products" style={{ color: plum }}>← Keep shopping</a></p>
    </>}
  </main>;
}
