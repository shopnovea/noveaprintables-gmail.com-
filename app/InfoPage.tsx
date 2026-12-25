import type { ReactNode } from "react";

export const infoHeading = {
  color: "#652C46",
  fontFamily: "Georgia, serif",
  fontWeight: "normal",
  fontSize: "1.5rem",
  marginTop: "28px",
} as const;

export const infoLink = { color: "#652C46", textDecoration: "underline" } as const;

/** Shared plain layout for the store information pages. */
export default function InfoPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main style={{ minHeight: "100vh", backgroundColor: "#FFFFFF", color: "#492D35", padding: "40px 20px", fontFamily: "Arial, sans-serif", fontSize: "1.125rem", lineHeight: 1.7, overflowWrap: "anywhere" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <a href="/" style={{ ...infoLink, display: "inline-block", padding: "12px 0" }}>BACK TO SHOP</a>
        <h1 style={{ fontFamily: "Georgia, serif", fontWeight: "normal", color: "#652C46", fontSize: "clamp(2rem, 5vw, 2.75rem)", textAlign: "center" }}>{title}</h1>
        {children}
      </div>
    </main>
  );
}
