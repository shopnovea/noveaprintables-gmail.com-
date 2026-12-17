"use client";

import { useEffect } from "react";

/** Google Customer Reviews: after checkout, Google offers the buyer a short
 * survey about their order (optional for them). Merchant Center account
 * 5930728956. Shown once per order. */
const MERCHANT_ID = 5930728956;
type OptIn = { show?: boolean; orderId?: string; email?: string; country?: string; deliveryDate?: string };
type Gapi = { load: (name: string, cb: () => void) => void;
  surveyoptin: { render: (o: Record<string, unknown>) => void } };

export default function GoogleReviewsOptIn({ sessionId }: { sessionId: string }) {
  useEffect(() => {
    if (!/^cs_(?:live|test)_[A-Za-z0-9]{8,240}$/.test(sessionId)) return;
    const shownKey = "novea-gcr-" + sessionId;
    try { if (sessionStorage.getItem(shownKey)) return; } catch { /* still fine */ }
    let cancelled = false;
    fetch("/api/review-optin?session_id=" + encodeURIComponent(sessionId), { cache: "no-store" })
      .then(r => (r.ok ? r.json() as Promise<OptIn> : null))
      .then(o => {
        if (cancelled || !o?.show || !o.orderId || !o.email || !o.deliveryDate) return;
        const w = window as unknown as { gapi?: Gapi; renderNoveaOptIn?: () => void };
        w.renderNoveaOptIn = () => {
          w.gapi?.load("surveyoptin", () => {
            w.gapi?.surveyoptin.render({
              merchant_id: MERCHANT_ID,
              order_id: o.orderId,
              email: o.email,
              delivery_country: o.country ?? "US",
              estimated_delivery_date: o.deliveryDate,
              opt_in_style: "CENTER_DIALOG",
            });
            try { sessionStorage.setItem(shownKey, "1"); } catch { /* fine */ }
          });
        };
        if (w.gapi) { w.renderNoveaOptIn(); return; }
        const script = document.createElement("script");
        script.src = "https://apis.google.com/js/platform.js?onload=renderNoveaOptIn";
        script.async = true; script.defer = true;
        document.body.appendChild(script);
      })
      .catch(() => { /* the order is fine either way */ });
    return () => { cancelled = true; };
  }, [sessionId]);
  return null;
}
