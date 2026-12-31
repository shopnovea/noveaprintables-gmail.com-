import type { Metadata } from "next";

// Owner 12/31: Google saw the empty cart as a "Soft 404". A cart is personal and
// should never be in Google, so it's marked not-for-search (links still followed).
export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: true },
};

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
