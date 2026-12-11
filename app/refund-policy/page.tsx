import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Returns & Refunds | Digital Downloads and Personalized Gifts | NOVÉA ODELIS",
  description:
    "Read NOVÉA ODELIS's no-return policy for digital downloads and made-to-order personalized gifts, including help with damaged, defective or incorrect merchandise.",
  alternates: { canonical: "https://noveaodelis.com/refund-policy" },
};

const heading = {
  color: "#652C46",
  fontFamily: "Georgia, serif",
  fontWeight: "normal",
  fontSize: "1.5rem",
  marginTop: "28px",
} as const;

export default function RefundPolicyPage() {
  return (
    <main style={{ minHeight: "100vh", backgroundColor: "#FFF7ED", color: "#492D35", padding: "40px 20px", fontFamily: "Arial, sans-serif", fontSize: "1.125rem", lineHeight: 1.7, overflowWrap: "anywhere" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <a href="/" style={{ color: "#652C46", textDecoration: "underline", display: "inline-block", padding: "12px 0" }}>BACK TO SHOP</a>
        <h1 style={{ fontFamily: "Georgia, serif", fontWeight: "normal", color: "#652C46", fontSize: "clamp(2rem, 5vw, 2.75rem)", textAlign: "center" }}>Returns &amp; Refunds</h1>
        <p>Last updated: December 11, 2026</p>

        <div style={{ backgroundColor: "#F5EDE3", border: "1px solid #DCC9B3", borderRadius: "16px", padding: "20px", textAlign: "center" }}>
          <strong style={{ color: "#652C46" }}>Novea Odelis</strong>
          <p style={{ margin: "8px 0 0" }}>Digital printables and made-to-order personalized merchandise have separate policies.</p>
        </div>

        <h2 style={heading}>Digital Downloads — No Returns or Refunds</h2>
        <p><strong>All digital downloads are final sale. We do not accept returns, exchanges or change-of-mind refunds for digital products once the files are made available after purchase, except where required by applicable law.</strong></p>
        <p>Digital products include coloring pages, activities, cursive worksheets and downloadable calendars. They are delivered electronically; no physical item is shipped. Purchased files can be downloaded again through the available purchase confirmation or account order-history tools.</p>
        <p>If a file cannot be accessed, is corrupted, is incorrect, or a charge appears to be duplicated, please contact us. We will investigate, restore access or supply a corrected file where possible, and provide an appropriate remedy or refund when warranted or required by law.</p>

        <h2 style={heading}>Personalized Merchandise — Made to Order</h2>
        <p>Physical products such as ornaments, clothing, tote bags, keychains, magnets, coasters and other keepsakes are personalized and made specifically for each customer after purchase.</p>
        <p><strong>We do not accept routine returns or exchanges for change of mind, an incorrect customer-selected size, color or design, or other customer ordering mistakes.</strong> Once an order has entered production, it generally cannot be changed or canceled. Please review all product options, personalization and shipping details before checkout.</p>
        <p>If you need to request a cancellation before production begins, contact us as soon as possible. We will review the order status, but cancellation is not guaranteed.</p>

        <h2 style={heading}>Damaged, Defective or Incorrect Physical Orders</h2>
        <p>If your personalized order arrives damaged, defective or different from what you ordered, contact us promptly with your order details, a description of the problem and clear photographs of the item and packaging, if available.</p>
        <p>We will review the issue with the fulfillment provider and offer a replacement, correction or refund when appropriate. Please contact us before sending anything back; an unsolicited return may not be accepted. If we require a return because of a confirmed seller or production error, we will explain the process and cover the necessary return shipping.</p>

        <h2 style={heading}>Shipping and Delivery</h2>
        <p>Eligible personalized products are produced after checkout and shipped to the U.S. address provided by the customer. When a product is marked <strong>Free U.S. Shipping</strong>, the standard U.S. shipping cost is included in its listed price. Optional faster shipping may be offered at checkout when available.</p>
        <p>Production and delivery estimates are not guarantees. Shipping options, eligibility and final costs are confirmed before payment. Digital downloads are delivered electronically, not by mail.</p>

        <h2 style={heading}>Your Consumer Rights</h2>
        <p>Nothing in this policy limits remedies or consumer rights that cannot lawfully be excluded. We review payment issues, missing deliveries and product defects in accordance with applicable law.</p>

        <h2 style={heading}>Digital File Licensing</h2>
        <p>Purchased and authorized free digital printables may be printed as often as you like for personal use. Digital files may not be shared, redistributed, resold or uploaded elsewhere. Commercial use is not included unless expressly authorized.</p>
        <p>Please review our <a href="/terms-of-use" style={{ color: "#652C46", textDecoration: "underline" }}>Terms of Use</a> for additional information.</p>

        <section aria-labelledby="questions-heading" style={{ backgroundColor: "#F5EDE3", border: "1px solid #DCC9B3", borderRadius: "16px", padding: "20px", margin: "32px auto", textAlign: "center" }}>
          <h2 id="questions-heading" style={{ ...heading, marginTop: 0 }}>Questions or Order Problems?</h2>
          <p>Email <a href="mailto:noveaprintables@gmail.com" style={{ color: "#652C46", textDecoration: "underline" }}>noveaprintables@gmail.com</a>.</p>
          <p style={{ marginBottom: 0 }}>Include your order number and a description of the issue. Do not send payment card information.</p>
        </section>

        <footer style={{ textAlign: "center", marginTop: "40px", color: "#492D35", fontFamily: "Georgia, serif" }}>Thank you for supporting NOVÉA ODELIS PRINTABLES. ♡</footer>
      </div>
    </main>
  );
}
