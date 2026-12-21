import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Printable Coloring Pages for Kids & Adults | NOVÉA ODELIS",
  description: "Free printable coloring pages for kids and adults: ocean animals, farm and woodland friends, flowers, butterflies, cozy scenes, Christmas and Thanksgiving. Get them all free by email.",
  alternates: { canonical: "https://noveaodelis.com/coloring-pages" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/coloring-pages",
    siteName: "NOVÉA ODELIS",
    title: "Free Printable Coloring Pages | NOVÉA ODELIS",
    description: "Free printable coloring pages for kids and adults: ocean animals, farm and woodland friends, flowers, butterflies, cozy scenes, Christmas and Thanksgiving. Get them all free by email.",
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
