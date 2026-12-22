import type { Metadata } from "next";
import { Suspense } from "react";
import BulkRequestForm from "./BulkRequestForm";

export const metadata: Metadata = {
  title: "Bulk Orders | NOVÉA ODELIS",
  description: "Ordering 10 or more personalized gifts? Save 5% on 10+ and 10% on 25+, with free U.S. shipping.",
  alternates: { canonical: "/bulk-orders" },
};

export default function BulkOrdersPage() {
  const plum = "#652C46";
  return <main style={{ maxWidth: 820, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 38, margin: "0 0 8px" }}>Bulk orders</h1>
    <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 0 20px" }}>
      Family reunions, teams, teachers, weddings, businesses: order 10 or more of the same personalized item and save.
      Free U.S. shipping is still included.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, margin: "0 0 26px" }}>
      {[["10–24 items", "5% off"], ["25 or more", "10% off"], ["Mix sizes & colors", "Same design, any mix"]].map(([h, t]) =>
        <div key={h} style={{ background: "#FAF6F8", border: "1px solid #EADDE3", borderRadius: 14, padding: 16, textAlign: "center" }}>
          <b style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 22, display: "block" }}>{t}</b>
          <span style={{ fontSize: 14 }}>{h}</span></div>)}
    </div>
    <p style={{ lineHeight: 1.6, margin: "0 0 24px" }}>Send your request below. We&apos;ll check it and email you a confirmed quote within 2 business days. Nothing is charged until you approve the quote.</p>
    <Suspense><BulkRequestForm /></Suspense>
  </main>;
}
