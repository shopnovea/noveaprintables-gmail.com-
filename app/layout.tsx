
import type { Metadata } from "next";
import SafeAnalytics from "./Analytics";
import BackToTop from "./BackToTop";
import NavigationPolish from "./NavigationPolish";
import SiteHeader from "./SiteHeader";
import OwnerPricingSync, {OwnerManagementLink} from "./OwnerPricingSync";
import NewsletterSignup from "./NewsletterSignup";

export const metadata: Metadata = {
  metadataBase: new URL("https://noveaodelis.com"),
  // Every page names its own address (without ?search, ?category… extras) as
  // the main one, so Google stops seeing shop links with extras as duplicates.
  // Pages that set their own canonical keep it.
  alternates: { canonical: "./" },
  title: "NOVÉA ODELIS | Personalized Gifts, Free Online Coloring & Printables",
  description: "NOVÉA ODELIS: Beautifully Personal. Refreshingly Affordable. Color online for free and explore thoughtfully priced personalized gifts, digital calendars and printable activities.",
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/",
    siteName: "NOVÉA ODELIS",
    title: "NOVÉA ODELIS | Personalized Gifts & Free Online Coloring",
    description: "Beautifully Personal. Refreshingly Affordable. Create and color online for free, then explore personalized gifts and creative activities at NOVÉA ODELIS.",
  },
  twitter: { card: "summary" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], shortcut: "/icon.svg" },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: ["s2rtK8RM7QNuZFi-M7MASwNgR3f09oocTggZP1rfaNM","XPIDoySsHc_0cEPvAcEPwuRJ_hj8b2T7Po19KsrcJjs"],
    other: {
      "msvalidate.01": "73B25D3FB831B001AA1E9718A3AC049F",
      "p:domain_verify": "053cbc4e892aa60da2c44f62b2993c45",
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": "https://noveaodelis.com/#organization",
      name: "NOVÉA ODELIS PRINTABLES",
      alternateName: "NOVÉA ODELIS",
      url: "https://noveaodelis.com/",
      description: "A creative online shop for personalized gifts, free online coloring, printable activities and digital calendars.",
      sameAs: [
        "https://www.facebook.com/profile.php?id=1438609042678116",
        "https://www.instagram.com/noveaodelis/",
        "https://www.pinterest.com/noveaodelis/",
        "https://www.tiktok.com/@noveaodelis"
      ],
      email: "noveaprintables@gmail.com",
      slogan: "Beautifully Personal. Refreshingly Affordable.",
    },
    {
      "@type": "WebSite",
      "@id": "https://noveaodelis.com/#website",
      url: "https://noveaodelis.com/",
      name: "NOVÉA ODELIS PRINTABLES",
      alternateName: "NOVÉA ODELIS",
      inLanguage: "en-US",
      publisher: {
        "@id": "https://noveaodelis.com/#organization",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        <SiteHeader />
        {children}
        <NewsletterSignup />
        <div
          role="navigation"
          aria-label="NOVÉA ODELIS social media"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px 22px",
            padding: "17px 16px",
            background: "#FFFFFF",
            borderTop: "1px solid #E6E1DD",
            color: "#652C46",
            fontFamily: "Arial, sans-serif",
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          <span style={{ fontWeight: 700 }}>Follow NOVÉA ODELIS</span>
          <a
            href="https://www.facebook.com/profile.php?id=1438609042678116"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#652C46", textDecoration: "underline" }}
          >
            Facebook
          </a>
          <a
            href="https://www.instagram.com/noveaodelis/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#652C46", textDecoration: "underline" }}
          >
            Instagram
          </a>
          <a
            href="https://www.pinterest.com/noveaodelis/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#652C46", textDecoration: "underline" }}
          >
            Pinterest
          </a>
          <a
            href="https://www.tiktok.com/@noveaodelis"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#652C46", textDecoration: "underline" }}
          >
            TikTok
          </a>
          <a href="/artists" style={{ color: "#652C46", textDecoration: "underline" }}>
            Artists: submit your art
          </a>
          <OwnerManagementLink />
        </div>
        <nav
          aria-label="Store information"
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "8px 20px",
            padding: "0 16px 18px",
            background: "#FFFFFF",
            fontFamily: "Arial, sans-serif",
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          {[
            ["Contact Us", "/contact"],
            ["About Us", "/about"],
            ["Shipping", "/shipping-policy"],
            ["Returns & Refunds", "/refund-policy"],
            ["Privacy Policy", "/privacy-policy"],
            ["Terms of Use", "/terms-of-use"],
          ].map(([label, href]) => (
            <a key={href} href={href} style={{ color: "#652C46", textDecoration: "underline" }}>{label}</a>
          ))}
          <span style={{ color: "#6B5A60", flexBasis: "100%", textAlign: "center" }}>
            © 2026 NOVÉA ODELIS · <a href="mailto:noveaprintables@gmail.com" style={{ color: "#6B5A60" }}>noveaprintables@gmail.com</a>
          </span>
        </nav>
        <OwnerPricingSync />
        <NavigationPolish />
        <style>{`header nav a[aria-current="page"],
.header nav a[aria-current="page"],
.shop-header nav a[aria-current="page"],
nav[aria-label="Main navigation"] a[aria-current="page"],
nav[aria-label="Primary navigation"] a[aria-current="page"] {
  text-decoration: underline !important;
  text-decoration-thickness: 2px !important;
  text-underline-offset: 6px !important;
  background: #FFFDFB !important;
  color: #652C46 !important;
  box-shadow: none !important;
}
.novea-free-shipping-text,
.novea-free-shipping {
  color: #247A43 !important;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
}
nav[aria-label="Breadcrumb"] [aria-current="page"] {
  text-decoration: none !important;
}
.header nav a.account-nav-link {
  background: #FFFDFB !important;
  color: #652C46 !important;
  border: 1px solid #BDA8B0;
}
.header nav a.account-nav-link:hover { background: #F7EDF1 !important; }
          /* The pages previously used mismatched filled "Back to" buttons.
             Give all section-return controls the same plain link treatment. */
          .shop-back button,
          .shop-back a,
          .novea-studio a.studio-back,
          nav[aria-label="Breadcrumb"] a {
            background: transparent !important;
            color: #652C46 !important;
            text-decoration: none !important;
            box-shadow: none !important;
            border: 0 !important;
            border-radius: 0 !important;
            font-weight: 700 !important;
          }
          .shop-back button:hover,
          .shop-back a:hover,
          .novea-studio a.studio-back:hover,
          nav[aria-label="Breadcrumb"] a:hover {
            text-decoration: underline !important;
            text-underline-offset: 4px !important;
          }
          .shop-back button,
          .shop-back a {
            min-height: 40px;
            padding: 8px 4px !important;
          }`}</style>
        <BackToTop />
        <SafeAnalytics />
      </body>
    </html>
  );
}
