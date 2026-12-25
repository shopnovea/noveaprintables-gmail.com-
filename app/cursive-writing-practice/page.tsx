import type { Metadata } from "next";
import Link from "next/link";
import FreeBrowse from "../FreeBrowse";

/** Cursive worksheets: free since 12/21 (owner). The old bundle shop is in git history. */
const url = "https://noveaodelis.com/cursive-writing-practice";
export const metadata: Metadata = {
  title: "Free Printable Cursive Writing Worksheets for Kids | NOVÉA ODELIS",
  description: "39 free printable cursive handwriting worksheets, including sheets in real handwriting. Cursive practice for ages 6–8, 9–11 and 12+, free by email.",
  alternates: { canonical: url }, robots: { index: true, follow: true },
  openGraph: { type: "website", url, siteName: "NOVÉA ODELIS", title: "Free Printable Cursive Writing Worksheets | NOVÉA ODELIS",
    description: "Free cursive word and phrase practice for growing writers, ages 6–8, 9–11 and 12+." },
};

export default function CursiveWritingPractice() {
  return <FreeBrowse sections={["cursive"]} title="Printable Cursive Writing Worksheets, free"
    intro="Cursive practice that grows with each writer, from everyday words to full sentences. Enter your email and we'll send you a download link, free."
    extra={<p style={{ fontSize: 14, marginTop: 12 }}>Want to practice right now?{" "}
      <Link href="/free-printables#free-cursive-practice" style={{ color: "#652C46", fontWeight: 700 }}>Try free cursive practice →</Link></p>}/>;
}
