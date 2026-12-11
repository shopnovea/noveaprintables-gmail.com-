import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cozy Printable Coloring Pages | NOVÉA ODELIS",
  description: "Explore cozy printable coloring pages with relaxing scenes and little everyday moments. Choose designs from NOVÉA's Cozy Little Moments PDF coloring collection.",
  alternates: { canonical: "https://noveaodelis.com/cozy-coloring" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/cozy-coloring",
    siteName: "NOVÉA ODELIS",
    title: "Cozy Coloring Page Collection | NOVÉA ODELIS",
    description: "Explore cozy printable coloring pages with relaxing scenes and little everyday moments. Choose designs from NOVÉA's Cozy Little Moments PDF coloring collection.",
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
