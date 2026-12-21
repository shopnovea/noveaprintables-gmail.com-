import type { Metadata } from "next";
import FreeBrowse from "../FreeBrowse";

export const metadata: Metadata = {
  title: "Free 2027 Printable Calendars | NOVÉA ODELIS",
  description: "Free 2027 printable calendars for your home, family, business and creative moments. Get them all by email.",
};

/** Calendars: free since 12/21 (owner). The old calendar shop (CalendarShop.tsx) is kept, unused. */
export default function CalendarsPage() {
  return <FreeBrowse sections={["calendars"]} title="2027 Printable Calendars, free"
    intro="Botanical, Color Your Own, Family Organizer, Minimalist and Small Business: full-year calendars to print at home. Enter your email and we'll send you a download link, free."
    extra={<p style={{ fontSize: 14, marginTop: 12 }}>Need it right now?{" "}
      <a href="/free-calendars/NOVEA_2027_Year_at_a_Glance.pdf" style={{ color: "#652C46", fontWeight: 700 }}>Download the 2027 Year at a Glance →</a></p>}/>;
}
