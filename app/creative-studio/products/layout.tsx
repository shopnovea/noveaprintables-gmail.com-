import type { Metadata } from "next";

// Search-only metadata for the existing personalized-gifts catalog.
// No changes to the product listings, editor, checkout or supplier checks.
export const metadata: Metadata = {
  title: "Personalized Gifts, Ornaments, Totes & Accessories | NOVÉA ODELIS",
  description:
    "Shop customizable gifts at NOVÉA ODELIS: personalized ornaments, tote bags, keychains, magnets, mouse pads, puzzles, candles, clothing and accessories. Upload your artwork and see eligible products before checkout.",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "https://noveaodelis.com/creative-studio/products",
    title: "Custom Gifts, Personalized Clothing & Keepsakes | NOVÉA ODELIS",
    description:
      "Explore NOVÉA's personalized gifts, accessories and keepsakes. Customize your favorites with photos or artwork. Product options and availability are checked before checkout.",
    siteName: "NOVÉA ODELIS",
  },
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
