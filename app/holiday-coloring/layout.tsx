import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Holiday Coloring Pages to Print | NOVÉA ODELIS",
  description: "Browse printable Christmas and Thanksgiving coloring pages at NOVÉA ODELIS. Choose holiday coloring designs and create your own printable PDF bundle.",
  alternates: { canonical: "https://noveaodelis.com/holiday-coloring" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/holiday-coloring",
    siteName: "NOVÉA ODELIS",
    title: "Holiday Coloring Page Collections | NOVÉA ODELIS",
    description: "Browse printable Christmas and Thanksgiving coloring pages at NOVÉA ODELIS. Choose holiday coloring designs and create your own printable PDF bundle.",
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
