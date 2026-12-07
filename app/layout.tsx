
import type { Metadata } from "next";
import SafeAnalytics from "./Analytics";
import BackToTop from "./BackToTop";

export const metadata: Metadata = {
  metadataBase: new URL("https://noveaodelis.com"),
  title: "NOVÉA ODELIS | Personalized Gifts, Free Online Coloring & Printables",
  description: "Color online for free, upload your artwork and create personalized magnets, ornaments, keychains and more at NOVÉA ODELIS. Explore digital calendars and printable activities too.",
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/",
    siteName: "NOVÉA ODELIS",
    title: "NOVÉA ODELIS | Personalized Gifts & Free Online Coloring",
    description: "Make something meaningful with your own photo or artwork. Explore personalized gifts, free online coloring and creative activities.",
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
      slogan: "Inspired by Life. Created with Love.",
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
