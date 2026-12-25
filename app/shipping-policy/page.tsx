import type { Metadata } from "next";
import InfoPage, { infoHeading, infoLink } from "../InfoPage";
import { BUSINESS, DELIVERY, FIRST_ORDER_TERMS } from "../../lib/business-info";

export const metadata: Metadata = {
  title: "Shipping & Delivery | NOVÉA ODELIS",
  description: "How long NOVÉA ODELIS personalized gifts take to make and ship, shipping costs, and where orders ship from.",
  alternates: { canonical: "https://noveaodelis.com/shipping-policy" },
};

export default function ShippingPolicyPage() {
  return (
    <InfoPage title="Shipping & Delivery">
      <p>Last updated: December 25, 2026</p>

      <div style={{ backgroundColor: "#F4F1EE", border: "1px solid #E6E1DD", borderRadius: "16px", padding: "20px", textAlign: "center" }}>
        <strong style={{ color: "#652C46" }}>Every gift is made to order just for you.</strong>
        <p style={{ margin: "8px 0 0" }}>Making: about {DELIVERY.make}. Shipping in the U.S.: about {DELIVERY.ship}.</p>
      </div>

      <h2 style={infoHeading}>Where we ship</h2>
      <p>We ship to addresses in the United States only.</p>

      <h2 style={infoHeading}>How long it takes</h2>
      <p>Your item is printed after you order, so delivery has two parts:</p>
      <ul>
        <li><strong>Making your item:</strong> about {DELIVERY.make}.</li>
        <li><strong>Shipping:</strong> about {DELIVERY.ship} after it&apos;s made.</li>
      </ul>
      <p>These are estimates. Times can be longer for some products, during holidays, or because of carrier delays. If faster shipping is offered for your item, you can pick it at checkout and any extra cost is shown before you pay.</p>

      <h2 style={infoHeading}>Shipping cost</h2>
      <p>Standard U.S. shipping is included in the price of most items, so there is nothing extra to pay for it. Rugs are the exception: their shipping cost is added at checkout and shown before you pay. Sales tax, where it applies, is also shown before you pay.</p>

      <h2 style={infoHeading}>Who makes and ships your order</h2>
      <p>{BUSINESS.name} designs and sells each item. Your order is printed and shipped by our print-on-demand partner&apos;s printing facilities, so it may arrive in more than one package and the return address may not be ours. Where it ships from depends on the product.</p>
      <p>You&apos;ll get an email with tracking when your order ships. You can also check <a href="/my-orders" style={infoLink}>My Orders</a>.</p>

      <h2 id="first-order" style={infoHeading}>First-order discount</h2>
      <p>{FIRST_ORDER_TERMS}</p>

      <h2 style={infoHeading}>Free printables</h2>
      <p>Free printables are emailed to you as a download link. Nothing is shipped.</p>

      <h2 style={infoHeading}>Problems with delivery</h2>
      <p>If your order is late, lost, damaged or wrong, email <a href={"mailto:" + BUSINESS.email} style={infoLink}>{BUSINESS.email}</a> and we&apos;ll help. See <a href="/refund-policy" style={infoLink}>Returns &amp; Refunds</a> for details.</p>
    </InfoPage>
  );
}
