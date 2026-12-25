
"use client";

import { useEffect, useRef, useState } from "react";
import { clearCart } from "../../lib/cart-store";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { clearLocalDesign } from "../../lib/local-design-backup";
import type { User } from "@supabase/supabase-js";
import GoogleReviewsOptIn from "../GoogleReviewsOptIn";

// Same uncompressed, CRC-checked ZIP format as the printable checkout success page.
// PDF files are already compressed, so the archive only needs to package them.
function makePrintableZip(files: { name: string; bytes: Uint8Array }[]) {
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  let offset = 0, centralSize = 0;
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
    return n >>> 0;
  });
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const bytes = file.bytes;
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];
    crc = (crc ^ 0xffffffff) >>> 0;
    const local = new Uint8Array(30 + name.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true);
    l.setUint16(6, 0x800, true); l.setUint16(12, 33, true);
    l.setUint32(14, crc, true); l.setUint32(18, bytes.length, true); l.setUint32(22, bytes.length, true);
    l.setUint16(26, name.length, true); local.set(name, 30);
    const entry = new Uint8Array(46 + name.length);
    const e = new DataView(entry.buffer);
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true);
    e.setUint16(6, 20, true); e.setUint16(8, 0x800, true);
    e.setUint32(16, crc, true); e.setUint32(20, bytes.length, true); e.setUint32(24, bytes.length, true);
    e.setUint16(28, name.length, true); e.setUint32(42, offset, true); entry.set(name, 46);
    parts.push(local.buffer, new Uint8Array(bytes).buffer);
    central.push(entry.buffer);
    offset += local.length + bytes.length;
    centralSize += entry.length;
  }
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
  e.setUint32(12, centralSize, true); e.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: "application/zip" });
}

type DigitalOrder = {
  session_id: string;
  created_at: string;
  title: string;
  page_count: number;
  amount_paid: number;
};

type Shipment = {
  carrier: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  delivered_at: string | null;
};

type Order = {
  id: string;
  product_type: string;
  product_name: string | null;
  quantity: number | null;
  item_price: number;
  shipping_amount: number | null;
  status: string;
  printify_status: string | null;
  printify_shipments: Shipment[] | null;
  shipped_at: string | null;
  delivered_at: string | null;
  tracking_synced_at: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  shipping_carrier: string | null;
  created_at: string | null;
  stripe_session_id: string | null;
};

export default function MyOrders() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [approvedPrintProof, setApprovedPrintProof] = useState<{orderId:string; url:string} | null>(null);
  const [printProofOrder, setPrintProofOrder] = useState<string | null>(null);
  const [printProofLoading, setPrintProofLoading] = useState(false);
  const [printProofError, setPrintProofError] = useState("");
  useEffect(() => () => { if (approvedPrintProof) URL.revokeObjectURL(approvedPrintProof.url); }, [approvedPrintProof]);
  useEffect(() => {
    setApprovedPrintProof(null);
    setPrintProofOrder(null);
    setPrintProofError("");
  }, [user?.id]);
  async function viewApprovedPrintProof(orderId:string) {
    setApprovedPrintProof(null);
    setPrintProofOrder(orderId);
    setPrintProofError("");
    setPrintProofLoading(true);
    try {
      const {data: {session},error} = await supabase.auth.getSession();
      if(error || !session?.access_token || session.user.id !== user?.id)
        throw new Error("Sign in again to view the original print file.");
      const response = await fetch("/api/order-artwork?orderId="+encodeURIComponent(orderId),{
        headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"
      });
      if(!response.ok) {
        const data = await response.json().catch(()=>null);
        throw new Error(data?.error || "The original approved print file is unavailable.");
      }
      const blob=await response.blob();
      if(blob.type!=="image/png"||blob.size<33)
        throw new Error("Could not verify the saved print file.");
      setApprovedPrintProof({orderId,url:URL.createObjectURL(blob)});
    } catch(err) {
      setPrintProofError(err instanceof Error?err.message:"Could not load this print file.");
    } finally {setPrintProofLoading(false);}
  }

  const [digitalOrders, setDigitalOrders] = useState<DigitalOrder[]>([]);
  const [digitalLoading, setDigitalLoading] = useState(true);
  const [showDigital,setShowDigital]=useState(false);
  const [showMerch,setShowMerch]=useState(true);
  const [openOrders,setOpenOrders]=useState<Set<string>>(()=>new Set());
  const [thumbs,setThumbs]=useState<Record<string,string>>({});
  const [digitalError, setDigitalError] = useState("");
  const [digitalIncomplete, setDigitalIncomplete] = useState(false);
  const [zipSession, setZipSession] = useState("");
  const [zipProgress, setZipProgress] = useState("");
  const [zipError, setZipError] = useState("");
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [error, setError] = useState("");
  const [checkoutSessionId, setCheckoutSessionId] = useState("");
  const [refreshAttempt, setRefreshAttempt] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "success") {
      const sessionId = params.get("session_id") || "";
      if (/^cs_(?:live|test)_[A-Za-z0-9]{8,240}$/.test(sessionId)) {
        setCheckoutSessionId(sessionId);
        // Paid: the next product starts with a blank workspace.
        try { sessionStorage.removeItem("novea-keepsake-working-draft-v1"); } catch {}
        void clearLocalDesign("novea-keepsake-working-draft-v1").catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setOrders([]);
    setError("");

    if (!user) {
      setOrdersLoading(false);
      return;
    }

    let active = true;
    setOrdersLoading(true);

    async function loadOrders() {
      try {
        // Customer order history uses the authenticated server endpoint,
        // avoiding direct browser access to the protected order ledger.
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || session.user.id !== user!.id) {
          throw new Error("Please sign in again.");
        }

        const response = await fetch("/api/my-orders", {
          method: "GET",
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = await response.json().catch(() => null);

        if (!active) return;
        if (!response.ok || !Array.isArray(result?.orders)) {
          throw new Error(result?.error || "Order history could not be loaded.");
        }

        setOrders(result.orders as Order[]);

      } catch {
        if (active) {
          setError(
            "We couldn’t load your orders. Please try again. If this continues, contact NOVÉA — you do not need to place another order."
          );
        }
      } finally {
        if (active) setOrdersLoading(false);
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, [user, refreshAttempt]);

  useEffect(() => {
    setDigitalOrders([]);
    setDigitalError("");
    setDigitalIncomplete(false);
    if (!user) {
      setDigitalLoading(false);
      return;
    }
    let active = true;
    setDigitalLoading(true);
    async function loadDigitalOrders() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session || session.user.id !== user!.id) throw new Error("Please sign in again.");
        const response = await fetch("/api/my-digital-orders", {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(result?.orders)) throw new Error("Digital downloads unavailable");
        if (active) {
          setDigitalOrders(result.orders as DigitalOrder[]);
          setDigitalIncomplete(Boolean(result.incomplete));
        }
      } catch {
        if (active) setDigitalError("We couldn't load your digital downloads. Try refreshing your orders. You don't need to purchase again.");
      } finally {
        if (active) setDigitalLoading(false);
      }
    }
    loadDigitalOrders();
    return () => { active = false; };
  }, [user, refreshAttempt]);

  async function downloadAllDigital() {
    if (zipSession || digitalOrders.length === 0) return;
    setZipSession("all");
    setZipProgress("Verifying your digital purchases...");
    setZipError("");
    try {
      // Each purchase is checked by the existing paid-session download endpoint.
      // Keep every purchase in its own ZIP folder to avoid duplicate PDF filenames.
      const files: { name: string; bytes: Uint8Array }[] = [];
      const expected = digitalOrders.reduce((sum, order) => sum + order.page_count, 0);
      if (expected < 1 || expected > 500) {
        throw new Error("Too many PDFs for a single download");
      }
      let totalBytes = 0;
      for (const [index, order] of digitalOrders.entries()) {
        setZipProgress(`Verifying purchase ${index + 1} of ${digitalOrders.length}...`);
        const response = await fetch(
          `/api/download?session_id=${encodeURIComponent(order.session_id)}&all=1`,
          { cache: "no-store" }
        );
        if (!response.ok) throw new Error("Purchase verification failed");
        const data = await response.json();
        if (!Array.isArray(data.files) || data.files.length !== order.page_count ||
            ![2, 5, 10, 20].includes(data.files.length)) {
          throw new Error("Incomplete purchase details");
        }
        const folder = `${String(index + 1).padStart(2, "0")}-${order.title
          .toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 56) || "printables"}`;
        const seen = new Set<string>();
        for (const file of data.files) {
          if (!file || typeof file.name !== "string" ||
              !/^[a-z0-9_-]+\.pdf$/.test(file.name) || seen.has(file.name) ||
              typeof file.url !== "string") {
            throw new Error("Invalid PDF listing");
          }
          const pdfUrl = new URL(file.url, window.location.origin);
          if (pdfUrl.protocol !== "https:") throw new Error("Invalid PDF URL");
          setZipProgress(`Preparing PDF ${files.length + 1} of ${expected}...`);
          const pdf = await fetch(pdfUrl.href, {
            credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
          });
          if (!pdf.ok) throw new Error("PDF download failed");
          const bytes = new Uint8Array(await pdf.arrayBuffer());
          if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
            throw new Error("Invalid PDF file");
          }
          totalBytes += bytes.length;
          if (totalBytes > 250 * 1024 * 1024) throw new Error("Download exceeds size limit");
          seen.add(file.name);
          files.push({ name: `${folder}/${file.name}`, bytes });
        }
      }
      if (files.length !== expected) throw new Error("Incomplete downloads");
      setZipProgress("Creating your ZIP file...");
      const blobUrl = URL.createObjectURL(makePrintableZip(files));
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "NOVEA-All-Purchased-Printables.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      setZipProgress("Your ZIP download has started. Check your Downloads folder.");
    } catch (error) {
      console.error("Digital ZIP download failed:", error instanceof Error ? error.message : "Unknown error");
      setZipProgress("");
      setZipError("We couldn't prepare all your PDFs as one ZIP. You can still use the individual download links below.");
    } finally {
      setZipSession("");
    }
  }

  // Owner 12/25: once a paid cart's orders show up, empty the cart.
  useEffect(() => {
    if (!checkoutSessionId) return;
    if (!orders.some(order => (order.stripe_session_id ?? "").startsWith(checkoutSessionId + "#"))) return;
    try {
      if (window.localStorage.getItem("novea-cart-pending")) {
        window.localStorage.removeItem("novea-cart-pending");
        clearCart();
      }
    } catch { /* ignore */ }
  }, [orders, checkoutSessionId]);
  const checkoutOrderRecorded = checkoutSessionId.length > 0 &&
    orders.some(order => order.stripe_session_id === checkoutSessionId ||
      (order.stripe_session_id ?? "").startsWith(checkoutSessionId + "#"));
  // Open the order the shopper just paid for; others stay folded.
  // Small picture of each order's saved design, so orders are easy to tell apart.
  useEffect(() => {
    if (!orders.length) return;
    let active = true;
    const made: string[] = [];
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const list = orders.slice(0, 30);
      for (let i = 0; i < list.length && active; i += 4) {
        await Promise.all(list.slice(i, i + 4).map(async order => {
          try {
            const r = await fetch("/api/order-thumbnail?orderId=" + encodeURIComponent(order.id),
              { headers: { Authorization: "Bearer " + session.access_token } });
            if (!r.ok) return;
            const blob = await r.blob();
            if (!active || blob.type !== "image/png") return;
            const u = URL.createObjectURL(blob); made.push(u);
            setThumbs(t => ({ ...t, [order.id]: u }));
          } catch { /* the gift icon stays */ }
        }));
      }
    })();
    return () => { active = false; made.forEach(u => URL.revokeObjectURL(u)); };
  }, [orders]);
  const autoOpened = useRef(false);
  function toggleOrder(id: string) {
    setOpenOrders(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }
  useEffect(() => {
    if (autoOpened.current) return;
    // A cart payment has one order per item (session id + "#line.unit"); open them all.
    const just = orders.filter(order => checkoutSessionId && (order.stripe_session_id === checkoutSessionId ||
      (order.stripe_session_id ?? "").startsWith(checkoutSessionId + "#")));
    if (just.length) { autoOpened.current = true; setOpenOrders(prev => { const next = new Set(prev); just.forEach(o => next.add(o.id)); return next; }); }
  }, [orders, checkoutSessionId]);

  useEffect(() => {
    if (!checkoutSessionId || !user || loading || ordersLoading || error ||
        checkoutOrderRecorded || refreshAttempt >= 6) return;
    const timer = window.setTimeout(() => setRefreshAttempt(attempt => attempt + 1), 5000);
    return () => window.clearTimeout(timer);
  }, [checkoutSessionId, user, loading, ordersLoading, error, checkoutOrderRecorded, refreshAttempt]);

  function money(amount: number) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  }

  function orderStatus(status: string) {
    const labels: Record<string, string> = {
      pending: "Pending",
      paid: "Payment Received",
      confirmed: "Order Confirmed",
      processing: "Processing",
      in_production: "In Production",
      shipped: "Shipped",
      delivered: "Delivered",
      cancelled: "Cancelled",
      canceled: "Cancelled",
      refunded: "Refunded",
      failed: "Order Issue",
      completed: "Completed",
    };

    return labels[status.toLowerCase()] ||
      status.replace(/_/g, " ");
  }

  function statusClass(status: string) {
    const value = status.toLowerCase();

    if (["delivered", "completed"].includes(value)) {
      return "status-green";
    }

    if (["shipped", "paid", "confirmed"].includes(value)) {
      return "status-blue";
    }

    if (
      ["cancelled", "canceled", "failed", "refunded"]
        .includes(value)
    ) {
      return "status-rose";
    }

    return "status-neutral";
  }

  function shippingStatus(order: Order) {
    const payment = order.status.toLowerCase();
    const status = (order.printify_status || "").toLowerCase();
    if (["cancelled", "canceled", "refunded", "failed"].includes(payment)) {
      return "Contact NOVÉA for order assistance.";
    }
    if (["canceled", "cancelled", "payment-not-received"].includes(status)) {
      return "Order awaiting review.";
    }
    if (order.delivered_at || payment === "delivered") return "Delivered";
    if (order.shipped_at || status === "fulfilled" || payment === "shipped") return "Shipped";
    if (status === "partially-fulfilled") return "Partially shipped";
    if (status === "in-production" || payment === "in_production") return "In production";
    if (order.tracking_number) return "Tracking available";
    if (["paid", "confirmed", "processing"].includes(payment)) return "Preparing your order";
    return "Awaiting order confirmation";
  }

  function safeTrackingUrl(value: string | null) {
    if (!value) return null;

    try {
      const url = new URL(value);

      return url.protocol === "https:"
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  return (
    <main className="my-orders">
      {checkoutSessionId && <GoogleReviewsOptIn sessionId={checkoutSessionId} />}

      <div className="orders-container">

        <nav className="top-links">

          <Link href="/">
            Home
          </Link>

          <Link href="/my-designs">
            My Designs
          </Link>

        </nav>

        <header>

          <p className="brand">NOVÉA ODELIS</p>

          <h1>My Orders</h1>

          <p>
            Your creations. Your keepsakes. Your orders.
          </p>

        </header>

        {checkoutSessionId && (
          <section role="status" aria-live="polite" style={{
            background:"#F4F1EE",border:"1px solid #E6E1DD",
            borderRadius:14,padding:"18px 22px",marginBottom:22,textAlign:"center"
          }}>
            <h2 style={{fontSize:23,color:"#652C46",margin:"0 0 8px"}}>
              {checkoutOrderRecorded ? "Your order is recorded!" : "Checking your order confirmation"}
            </h2>
            <p style={{margin:"0 0 12px"}}>
              {checkoutOrderRecorded
                ? "Your payment and order were recorded. Personalized merchandise is reviewed before production."
                : "You returned from Stripe. If your payment completed, your order should appear here after confirmation."}
            </p>
            {/* Owner 12/24: easy second order (until a full cart exists). */}
            {checkoutOrderRecorded && (
              <a href="/creative-studio/products" style={{display:"inline-block",background:"#652C46",color:"white",
                borderRadius:24,padding:"12px 24px",fontWeight:700,textDecoration:"none",marginBottom:4}}>
                Make another gift</a>
            )}
            {!checkoutOrderRecorded && (
              <>
                <button type="button" onClick={() => setRefreshAttempt(count => count + 1)}
                  disabled={loading || ordersLoading}
                  style={{background:"#652C46",color:"white",border:0,borderRadius:24,
                    padding:"11px 20px",fontWeight:700,cursor:"pointer"}}>
                  {ordersLoading ? "Checking..." : "Refresh Order Status"}
                </button>
                <p style={{fontSize:14,margin:"12px 0 0"}}>
                  {refreshAttempt >= 6
                    ? "Still not showing? Please contact NOVÉA with your Stripe receipt. Do not pay again."
                    : "No need to pay again while the order is being confirmed."}
                </p>
              </>
            )}
          </section>
        )}

        {loading ? (
          <p className="center">
            Loading your account...
          </p>

        ) : !user ? (

          <section className="empty-card">

            <div className="large-icon">📦</div>

            <h2>Welcome to My Orders</h2>

            <p>
              Sign in to view your order history,
              order status and shipping information.
            </p>

            <p>
              Use the same account you use for My Designs.
            </p>

            <Link href="/my-designs" className="primary">
              Sign In or Create an Account
            </Link>

          </section>

        ) : (

          <>

            <section className="account-bar">

              <div>

                <strong>
                  Your NOVÉA account
                </strong>

                <p>{user.email}</p>

              </div>

              <Link
                href="/my-designs"
                className="secondary"
              >
                My Designs
              </Link>

            </section>

            <section aria-labelledby="digital-downloads-heading" style={{
              background:"#FFF9F3",border:"1px solid #DFCFC8",borderRadius:16,
              padding:"22px",margin:"22px 0 30px"
            }}>
              <h2 id="digital-downloads-heading" style={{margin:"0 0 8px",color:"#652C46",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>Digital Downloads <button type="button" onClick={()=>setShowDigital(v=>!v)} aria-expanded={showDigital} style={{background:"#fff",color:"#652C46",border:"1px solid #652C46",borderRadius:18,padding:"6px 14px",fontWeight:700,cursor:"pointer",fontSize:14}}>{showDigital?"Hide ▴":"Show ▾"}</button></h2>
              {showDigital&&(<>
              <p style={{margin:"0 0 18px",lineHeight:1.6}}>Purchased coloring pages, activities and cursive worksheets. Download them again any time without paying again.</p>
              {!digitalLoading && !digitalError && digitalOrders.length > 0 && (
                <div style={{margin:"12px 0 24px"}}>
                  <button type="button" className="primary"
                    disabled={Boolean(zipSession)}
                    onClick={downloadAllDigital}>
                    {zipSession ? "Preparing ZIP..." : "Download All"}
                  </button>
                  <p style={{fontSize:14,margin:"10px 0 0"}}>
                    Save all your purchased printables in one ZIP, organized by purchase.
                  </p>
                  {zipProgress && <p role="status" style={{fontSize:14,marginTop:10}}>{zipProgress}</p>}
                  {zipError && <p role="alert" style={{fontSize:14,marginTop:10}}>{zipError}</p>}
                </div>
              )}
              {digitalLoading ? (
                <p role="status">Loading your printable purchases...</p>
              ) : digitalError ? (
                <div><p role="alert">{digitalError}</p>
                  <button className="secondary" type="button" onClick={()=>setRefreshAttempt(count=>count+1)}>Try Again</button>
                </div>
              ) : digitalOrders.length===0 ? (
                <p>No digital purchases found for this account yet. Use the same verified email address you entered at checkout.</p>
              ) : (
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,270px),1fr))",gap:16}}>
                  {digitalOrders.map(order=>(
                    <article key={order.session_id} className="order-card" style={{padding:20,margin:0}}>
                      <div style={{display:"flex",gap:12,alignItems:"center",marginBottom:12}}>
                        <span style={{fontSize:28}} aria-hidden="true">📄</span>
                        <div><strong style={{color:"#602840"}}>{order.title}</strong>
                          <p style={{margin:"4px 0 0",fontSize:14}}>{order.page_count} printable PDF{order.page_count!==1?"s":""}</p>
                        </div>
                      </div>
                      <p style={{fontSize:14,margin:"0 0 6px"}}>
                        {new Date(order.created_at).toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})}
                      </p>
                      <p style={{margin:"0 0 16px",fontWeight:600}}>
                        {order.amount_paid===0?"Completed with promo code":money(order.amount_paid/100)}
                      </p>
                      <Link
                        href={`/success?session_id=${encodeURIComponent(order.session_id)}#individual-downloads`}
                        style={{color:"#652C46",textDecoration:"underline",fontWeight:600,fontSize:14}}
                      >
                        Download individual PDFs
                      </Link>
                    </article>
                  ))}
                </div>
              )}
              {!digitalLoading&&!digitalError&&digitalIncomplete&&(
                <p style={{fontSize:14,marginTop:18}}>Some older digital orders may not be listed yet. Your original confirmation-page link still works for re-downloading your files.</p>
              )}
              </>)}
            </section>

            <div className="section-heading">

              <div>

                <h2 style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>Your Merchandise Orders <button type="button" onClick={()=>setShowMerch(v=>!v)} aria-expanded={showMerch} style={{background:"#fff",color:"#652C46",border:"1px solid #652C46",borderRadius:18,padding:"6px 14px",fontWeight:700,cursor:"pointer",fontSize:14}}>{showMerch?"Hide ▴":"Show ▾"}</button></h2>

                {!ordersLoading && !error && (
                  <p>
                    {orders.length}{" "}
                    {orders.length === 1
                      ? "order"
                      : "orders"}
                  </p>
                )}

              </div>

              <Link
                href="/creative-studio/products"
                className="primary"
              >
                Explore Keepsakes
              </Link>

            </div>

            {showMerch&&(<>
            {ordersLoading ? (

              <p className="center">
                Loading your orders...
              </p>

            ) : error ? (

              <section className="empty-card">

                <p role="alert">{error}</p>

                <button
                  className="primary"
                  onClick={() => setRefreshAttempt(count => count + 1)}
                >
                  Try Again
                </button>

              </section>

            ) : orders.length === 0 ? (

              <section className="empty-card">

                <div className="large-icon">📦</div>

                <h2>{checkoutSessionId && !checkoutOrderRecorded ? "Order confirmation pending" : "No Merchandise Orders Yet"}</h2>

                <p>
                  Your future purchases will appear here.
                </p>

                <p>
                  Turn your creativity into something
                  special with NOVÉA.
                </p>

                <Link
                  href="/creative-studio"
                  className="primary"
                >
                  Explore Creative Studio
                </Link>

              </section>

            ) : (

              <div className="order-list">

                {orders.map(order => {

                  const packages = Array.isArray(order.printify_shipments)
                    ? order.printify_shipments.filter(p => p && (p.tracking_number || p.tracking_url || p.delivered_at))
                    : [];
                  const shipments = packages.length ? packages :
                    (order.tracking_number || order.tracking_url || order.shipping_carrier) ? [{
                      carrier: order.shipping_carrier,
                      tracking_number: order.tracking_number,
                      tracking_url: order.tracking_url,
                      delivered_at: order.delivered_at,
                    }] : [];

                  const subtotal =
                    Number(order.item_price || 0) *
                    Number(order.quantity ?? 1);

                  const shipping =
                    Number(order.shipping_amount || 0);
                  const basicIncluded=order.product_name?.endsWith(" · Basic US shipping included")===true;

                  return (

                    <article
                      key={order.id}
                      className="order-card"
                    >
                      <button type="button" className="order-summary"
                        aria-expanded={openOrders.has(order.id)}
                        onClick={() => toggleOrder(order.id)}>
                        <span aria-hidden="true" className="order-summary-arrow">{openOrders.has(order.id) ? "▴" : "▾"}</span>
                        <span className="order-thumb">{thumbs[order.id]
                          ? <img src={thumbs[order.id]} alt="Your design" />
                          : <span aria-hidden="true">🎁</span>}</span>
                        <span className="order-summary-name">
                          {order.product_name?.replace(" · Basic US shipping included","") || "NOVÉA Product"}
                          <small>
                            {order.created_at ? new Date(order.created_at).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) : ""}
                            {" · "}{orderStatus(order.status)}
                          </small>
                        </span>
                        <strong>{money(basicIncluded ? subtotal+shipping : subtotal)}</strong>
                      </button>
                      {openOrders.has(order.id) && (<div style={{marginTop:16}}>

                      <div className="order-header">

                        <div>

                          <p className="small-label">
                            ORDER REFERENCE
                          </p>

                          <strong>
                            #{order.id.toUpperCase()}
                          </strong>

                          <p className="order-date">
                            {order.created_at
                              ? new Date(
                                  order.created_at
                                ).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "long",
                                    day: "numeric",
                                    year: "numeric",
                                  }
                                )
                              : "Date unavailable"}
                          </p>

                        </div>

                        <span
                          className={
                            "status " +
                            statusClass(order.status)
                          }
                        >
                          {orderStatus(order.status)}
                        </span>

                      </div>

                      <div className="product-row">

                        <div className="product-icon">
                          {thumbs[order.id]
                            ? <img src={thumbs[order.id]} alt="Your design" style={{width:"100%",height:"100%",objectFit:"contain"}} />
                            : "🎁"}
                        </div>

                        <div className="product-details">

                          <h3>
                            {order.product_name?.replace(" · Basic US shipping included","") ||
                              "NOVÉA Product"}
                          </h3>

                          <p>
                            Quantity: {order.quantity ?? 1}
                          </p>

                        </div>

                        <strong>
                          {money(basicIncluded ? subtotal+shipping : subtotal)}
                        </strong>

                      </div>

                      {order.product_type === "mouse-pad" && (
                        <section style={{margin:"0 0 16px",padding:"12px 16px",background:"#fffaf5",border:"1px solid #e6d5ca",borderRadius:10}}>
                          <button type="button" disabled={printProofLoading && printProofOrder===order.id}
                            onClick={() => { void viewApprovedPrintProof(order.id); }}
                            style={{background:"#652C46",border:0,color:"white",padding:"10px 16px",borderRadius:8,cursor:"pointer",fontWeight:700}}>
                            View Original Approved Print File
                          </button>
                          <p style={{fontSize:13,margin:"8px 0 0"}}>
                            View the original PNG saved with this paid order—not the current editable design.
                            Use it to compare placement and color if a delivered item differs.
                          </p>
                          {printProofOrder===order.id && (
                            <div style={{marginTop:12}}>
                              {printProofLoading && <p role="status">Retrieving your saved order artwork…</p>}
                              {printProofError && <p role="alert" style={{color:"#a52c39"}}>{printProofError}</p>}
                              {approvedPrintProof?.orderId===order.id && (
                                <img src={approvedPrintProof.url} alt="Exact original approved print artwork for this mouse pad order"
                                  style={{display:"block",width:"100%",maxWidth:440,margin:"12px auto",border:"1px solid #d2c2b6",borderRadius:8}}/>
                              )}
                              <button type="button" onClick={() => {setPrintProofOrder(null);setApprovedPrintProof(null);setPrintProofError("");}}
                                style={{marginTop:8,padding:"8px 15px",border:"1px solid #652C46",background:"white",borderRadius:8,cursor:"pointer"}}>
                                Close Print File
                              </button>
                            </div>
                          )}
                        </section>
                      )}

                      <div className="price-summary">
                        {basicIncluded ? <>
                          <div><span>Merchandise with US shipping</span>
                            <span>{money(subtotal+shipping)}</span></div>
                          <div><span>US shipping</span><span>Included</span></div>
                          <p className="order-date">If faster delivery was selected, its charge is part of the final total shown here.</p>
                        </> : <>
                          <div><span>Subtotal</span><span>{money(subtotal)}</span></div>
                          <div><span>Shipping</span><span>{money(shipping)}</span></div>
                        </>}
                        <div className="total">
                          <strong>Order total before tax</strong>
                          <strong>{money(subtotal+shipping)}</strong>
                        </div>
                      </div>

                      <div className="shipping-box">

                        <h3>Shipping & Tracking</h3>
                        <p><strong>Order progress:</strong>{" "}{shippingStatus(order)}</p>
                        {order.tracking_synced_at && (
                          <p className="order-date">Last updated: {new Date(order.tracking_synced_at).toLocaleString()}</p>
                        )}

                        {order.shipped_at && <p>Shipped: {new Date(order.shipped_at).toLocaleDateString()}</p>}
                        {order.delivered_at && <p>Delivered: {new Date(order.delivered_at).toLocaleDateString()}</p>}
                        {shipments.length === 0 ? (
                          <p>Tracking information is not available yet.</p>
                        ) : shipments.map((shipment, index) => {
                          const trackingLink = safeTrackingUrl(shipment.tracking_url);
                          return (
                            <div key={index} className="shipment-card">
                              <strong>Package {index + 1}</strong>
                              {shipment.carrier && <p>Carrier: {shipment.carrier}</p>}
                              {shipment.tracking_number && <p>Tracking number: {shipment.tracking_number}</p>}
                              {shipment.delivered_at && <p>Delivered: {new Date(shipment.delivered_at).toLocaleDateString()}</p>}
                              {trackingLink && <a href={trackingLink} target="_blank" rel="noopener noreferrer" className="secondary">Track Package {index + 1}</a>}
                            </div>
                          );
                        })}

                      </div>

                        <button type="button" className="order-close" onClick={() => toggleOrder(order.id)}>Hide details ▴</button>
                      </div>)}
                    </article>

                  );
                })}

              </div>

            )}
            </>)}

          </>

        )}

        <p className="tagline">
          Created by you. Made for you. ♡
        </p>

      </div>

      <style>{`

        .my-orders {
          min-height: 85vh;
          background: #F4F2F0;
          color: #602840;
          padding: 28px 20px 60px;
          font-family: Arial, sans-serif;
        }

        .my-orders .orders-container {
          max-width: 1100px;
          margin: auto;
        }

        .my-orders .top-links {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
        }

        .my-orders .top-links a {
          color: #602840;
          font-weight: 600;
          text-decoration: none;
        }

        .my-orders header {
          text-align: center;
          margin: 25px 0 30px;
        }

        .my-orders .brand {
          font-family: Georgia, "Times New Roman", serif;
          font-weight: 600;
          font-size: clamp(1.45rem, 3.6vw, 1.95rem);
          line-height: 1.2;
          letter-spacing: .035em;
          color: #652C46;
          margin: 0 auto 8px;
          white-space: nowrap;
        }

        .my-orders h1 {
          font-size: clamp(30px, 5vw, 38px);
          margin: 12px 0;
        }

        .my-orders h2 {
          margin-top: 0;
        }

        .my-orders .primary,
        .my-orders .secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 12px 18px;
          border-radius: 10px;
          box-sizing: border-box;
          font-size: 15px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
        }

        .my-orders .primary {
          background: #602840;
          color: white;
          border: 0;
        }

        .my-orders .secondary {
          background: white;
          color: #602840;
          border: 1px solid #602840;
        }

        .my-orders .account-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          background: #BFD3E3;
          padding: 18px 22px;
          border-radius: 14px;
        }

        .my-orders .account-bar p {
          margin: 6px 0 0;
          overflow-wrap: anywhere;
        }

        .my-orders .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin: 30px 0 20px;
        }

        .my-orders .section-heading h2 {
          margin: 0 0 5px;
        }

        .my-orders .section-heading p {
          font-size: 14px;
          color: #806775;
          margin: 0;
        }

        .my-orders .empty-card {
          background: white;
          border: 1px solid #E6E1DD;
          border-radius: 18px;
          padding: 40px 24px;
          text-align: center;
          line-height: 1.7;
        }

        .my-orders .empty-card .primary {
          margin-top: 15px;
        }

        .my-orders .large-icon {
          font-size: 46px;
          margin-bottom: 15px;
        }

        .my-orders .order-list {
          display: grid;
          gap: 22px;
        }

        .my-orders .order-card {
          background: white;
          border: 1px solid #E6E1DD;
          border-radius: 16px;
          padding: 22px;
          overflow: hidden;
        }

        .my-orders .order-summary { width:100%; display:flex; align-items:center; gap:14px; background:none; border:0; padding:0; text-align:left; cursor:pointer; font:inherit; color:inherit; }
        .order-summary-name { flex:1; min-width:0; font-weight:700; color:#3a2730; }
        .order-summary-name small { display:block; font-weight:400; color:#6f5f66; font-size:13px; margin-top:3px; }
        .order-summary-arrow { color:#fff; background:#652C46; border-radius:50%; width:28px; height:28px; flex:0 0 28px; display:inline-flex; align-items:center; justify-content:center; font-size:14px; }
        .order-summary-name { overflow-wrap:anywhere; }
        .order-thumb { flex:0 0 52px; width:52px; height:52px; border-radius:8px; background:#f4efe9; border:1px solid #e6ddd5; display:inline-flex; align-items:center; justify-content:center; overflow:hidden; font-size:22px; }
        .order-thumb img { width:100%; height:100%; object-fit:contain; }
        .order-close { display:block; margin:14px auto 0; background:#fff; color:#652C46; border:1px solid #652C46; border-radius:18px; padding:8px 16px; font-weight:700; cursor:pointer; }
        .order-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding-bottom: 18px;
          border-bottom: 1px solid #E6E1DD;
          overflow-wrap: anywhere;
        }

        .my-orders .small-label {
          font-size: 11px;
          letter-spacing: 1px;
          margin: 0 0 6px;
        }

        .my-orders .order-date {
          font-size: 13px;
          color: #806775;
          margin: 7px 0 0;
        }

        .my-orders .status {
          display: inline-block;
          padding: 8px 13px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 600;
        }

        .my-orders .status-green {
          background: #E0E6D9;
        }

        .my-orders .status-blue {
          background: #BFD3E3;
        }

        .my-orders .status-rose {
          background: #EADCE5;
        }

        .my-orders .status-neutral {
          background: #F4F1EE;
        }

        .my-orders .product-row {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 20px 0;
        }

        .my-orders .product-icon {
          display: grid;
          place-items: center;
          width: 65px;
          height: 65px;
          flex-shrink: 0;
          background: #F4EFE8;
          border-radius: 10px;
          font-size: 30px;
        }

        .my-orders .product-details {
          flex: 1;
          min-width: 0;
        }

        .my-orders .product-details h3 {
          margin: 0 0 7px;
          overflow-wrap: anywhere;
        }

        .my-orders .product-details p {
          margin: 0;
          font-size: 14px;
        }

        .my-orders .price-summary {
          background: #F4EFE8;
          border-radius: 10px;
          padding: 16px;
        }

        .my-orders .price-summary > div {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin: 7px 0;
        }

        .my-orders .total {
          border-top: 1px solid #D6C7BC;
          padding-top: 12px;
          font-size: 16px;
        }

        .my-orders .shipping-box {
          margin-top: 20px;
          background: #F4F2F0;
          border-radius: 10px;
          padding: 16px;
          overflow-wrap: anywhere;
        }

        .my-orders .shipment-card {
          background: white;
          border: 1px solid #E6E1DD;
          border-radius: 10px;
          padding: 14px;
          margin-top: 12px;
        }

        .my-orders .shipping-box h3 {
          font-size: 16px;
          margin: 0 0 10px;
        }

        .my-orders .shipping-box p {
          font-size: 14px;
          line-height: 1.6;
        }

        .my-orders .center {
          text-align: center;
        }

        .my-orders .tagline {
          text-align: center;
          font-family: Georgia, serif;
          font-style: italic;
          margin-top: 30px;
        }

        .my-orders a:focus-visible,
        .my-orders button:focus-visible {
          outline: 3px solid #BFD3E3;
          outline-offset: 3px;
        }

        @media (max-width: 600px) {

          .my-orders {
            padding: 22px 15px 40px;
          }

          .my-orders .order-card {
            padding: 16px;
          }

          .my-orders .section-heading .primary {
            width: 100%;
          }

          .my-orders .empty-card {
            padding: 30px 18px;
          }

          .my-orders .product-icon {
            width: 48px;
            height: 48px;
            font-size: 24px;
          }

        }

      `}</style>

    </main>
  );
}
