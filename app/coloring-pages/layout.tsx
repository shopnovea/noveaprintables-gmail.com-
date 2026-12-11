import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Printable Coloring Pages for Kids & Adults | NOVÉA ODELIS",
  description: "Shop printable coloring pages for kids and adults. Choose ocean animals, farm and woodland friends, flowers, butterflies, cozy scenes, Christmas and seasonal PDF designs. Build your own bundle.",
  alternates: { canonical: "https://noveaodelis.com/coloring-pages" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/coloring-pages",
    siteName: "NOVÉA ODELIS",
    title: "Printable Coloring Pages & PDF Bundles | NOVÉA ODELIS",
    description: "Shop printable coloring pages for kids and adults. Choose ocean animals, farm and woodland friends, flowers, butterflies, cozy scenes, Christmas and seasonal PDF designs. Build your own bundle.",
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
