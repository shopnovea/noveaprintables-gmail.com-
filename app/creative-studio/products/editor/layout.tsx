import type { Metadata } from "next";
import type { ReactNode } from "react";

// Each ?variant=… address is its own product page (Google Shopping links
// to them). Don't inherit the site-wide "./" canonical, which would point
// every product at the bare editor page.
export const metadata: Metadata = { alternates: { canonical: null } };

export default function EditorLayout({ children }: { children: ReactNode }) {
  return children;
}
