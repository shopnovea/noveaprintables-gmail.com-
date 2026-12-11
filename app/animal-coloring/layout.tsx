import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Printable Animal Coloring Pages | NOVÉA ODELIS",
  description: "Find printable animal coloring pages featuring ocean friends, farm animals and woodland wildlife. Choose your favorite designs and build a printable PDF coloring bundle.",
  alternates: { canonical: "https://noveaodelis.com/animal-coloring" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/animal-coloring",
    siteName: "NOVÉA ODELIS",
    title: "Animal Coloring Page Collections | NOVÉA ODELIS",
    description: "Find printable animal coloring pages featuring ocean friends, farm animals and woodland wildlife. Choose your favorite designs and build a printable PDF coloring bundle.",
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
