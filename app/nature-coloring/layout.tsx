import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Flowers & Butterflies Printable Coloring Pages | NOVÉA ODELIS",
  description: "Explore printable nature coloring pages with flowers and butterflies. Choose designs from NOVÉA's Flowers & Butterflies printable PDF collection.",
  alternates: { canonical: "https://noveaodelis.com/nature-coloring" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/nature-coloring",
    siteName: "NOVÉA ODELIS",
    title: "Nature Coloring Pages: Flowers & Butterflies | NOVÉA ODELIS",
    description: "Explore printable nature coloring pages with flowers and butterflies. Choose designs from NOVÉA's Flowers & Butterflies printable PDF collection.",
  },
  twitter: { card: "summary" },
};

export default function ColoringSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
