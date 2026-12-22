import Link from "next/link";
import FreeBrowse from "../FreeBrowse";

/** Coloring Pages: all free since 12/21 (owner). The old bundle shop is in git history. */
export default function ColoringPages() {
  return <FreeBrowse sections={["coloring"]} title="Coloring Pages, all free"
    intro="Print as many pages as you like, for kids and grown-ups. Enter your email and we'll send you a download link, free."
    extra={<p style={{ fontSize: 14, marginTop: 12 }}>Want to color on screen and put it on a gift?{" "}
      <Link href="/creative-studio/gallery" style={{ color: "#652C46", fontWeight: 700 }}>Color online →</Link></p>}/>;
}
