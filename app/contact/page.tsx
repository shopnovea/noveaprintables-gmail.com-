import type { Metadata } from "next";
import InfoPage, { infoHeading, infoLink } from "../InfoPage";
import { BUSINESS } from "../../lib/business-info";

export const metadata: Metadata = {
  title: "Contact Us | NOVÉA ODELIS",
  description: "How to reach NOVÉA ODELIS about an order, a personalized gift or a free printable.",
  alternates: { canonical: "https://noveaodelis.com/contact" },
};

export default function ContactPage() {
  const mailto = "mailto:" + BUSINESS.email;
  return (
    <InfoPage title="Contact Us">
      <div style={{ backgroundColor: "#F4F1EE", border: "1px solid #E6E1DD", borderRadius: "16px", padding: "24px", textAlign: "center" }}>
        <p style={{ margin: 0 }}>The best way to reach us is by email:</p>
        <p style={{ margin: "8px 0", fontSize: "1.35rem" }}>
          <a href={mailto} style={{ ...infoLink, fontWeight: 700 }}>{BUSINESS.email}</a>
        </p>
        <p style={{ margin: 0 }}>We answer every email {BUSINESS.replyTime}.</p>
      </div>

      <h2 style={infoHeading}>Business details</h2>
      <ul>
        <li><strong>Business name:</strong> {BUSINESS.name}</li>
        <li><strong>Email:</strong> <a href={mailto} style={infoLink}>{BUSINESS.email}</a></li>
        {BUSINESS.phone && <li><strong>Phone:</strong> <a href={"tel:" + BUSINESS.phone.replace(/[^\d+]/g, "")} style={infoLink}>{BUSINESS.phone}</a></li>}
        {BUSINESS.mailingAddress && <li><strong>Mailing address:</strong> {BUSINESS.mailingAddress}</li>}
        <li><strong>Based in:</strong> {BUSINESS.location}</li>
        <li><strong>Website:</strong> noveaodelis.com</li>
      </ul>

      <h2 style={infoHeading}>Help with an order</h2>
      <p>Please include your order email and, if you can, a photo of the item. For damaged, defective or incorrect items, see our <a href="/refund-policy" style={infoLink}>Returns &amp; Refunds</a> page. For delivery times, see <a href="/shipping-policy" style={infoLink}>Shipping</a>.</p>
      <p>Please don&apos;t mail items back without emailing us first.</p>
    </InfoPage>
  );
}
