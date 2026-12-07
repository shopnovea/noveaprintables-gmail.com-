
import type { Metadata } from "next";
import SafeAnalytics from "./Analytics";
import BackToTop from "./BackToTop";

export const metadata: Metadata = {
  metadataBase: new URL("https://noveaodelis.com"),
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
  robots: {
    index: true,
    follow: true,
  },
  verification: {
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
        "https://www.instagram.com/noveaodelis/",
        "https://www.pinterest.com/noveaodelis/"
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
        {children}
        <BackToTop />
        <SafeAnalytics />
      </body>
    </html>
  );
}
