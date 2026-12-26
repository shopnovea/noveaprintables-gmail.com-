import type { Metadata } from "next";
import InfoPage, { infoHeading, infoLink } from "../InfoPage";
import { BUSINESS } from "../../lib/business-info";

export const metadata: Metadata = {
  title: "About Us | NOVÉA ODELIS",
  description: "NOVÉA ODELIS is a small business that makes personalized gifts and free printables.",
  alternates: { canonical: "https://noveaodelis.com/about" },
};

export default function AboutPage() {
  return (
    <InfoPage title="About NOVÉA ODELIS">
      <p style={{ textAlign: "center", fontFamily: "Georgia, serif", color: "#652C46", fontSize: "1.25rem" }}>Inspired by Life. Created with Love.</p>

      <p>{BUSINESS.name} is a small, owner-run business based in {BUSINESS.location}. We started in November 2026 to make personalized gifts feel personal again.</p>

      <h2 style={infoHeading}>What we make</h2>
      <ul>
        <li><strong>Personalized gifts:</strong> mugs, shirts, totes, blankets and more with your own photo, name or artwork, or one of our designs you color yourself.</li>
        <li><strong>Free printables:</strong> coloring pages, cursive practice, activity sheets and calendars, free to download.</li>
      </ul>

      <h2 style={infoHeading}>How your order is made</h2>
      <p>You design your item on our site and see a preview before you buy. After you order, it&apos;s printed just for you by our print-on-demand partner&apos;s printing facilities and shipped straight to you. See <a href="/shipping-policy" style={infoLink}>Shipping</a> for delivery times.</p>

      <h2 style={infoHeading}>Questions?</h2>
      <p>Email us at <a href={"mailto:" + BUSINESS.email} style={infoLink}>{BUSINESS.email}</a>. A real person answers every email. More ways to reach us are on our <a href="/contact" style={infoLink}>Contact</a> page.</p>

      <p style={{fontSize:12,color:"#777",marginTop:28}}>Little pictures in our design tool are from Twemoji by Twitter, Inc. and other contributors, used under <a href="https://creativecommons.org/licenses/by/4.0/" style={infoLink} target="_blank" rel="noopener noreferrer">CC-BY 4.0</a>.</p>
    </InfoPage>
  );
}
