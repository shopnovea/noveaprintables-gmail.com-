import type { Metadata } from "next";
import CalendarShop from "./CalendarShop";

export const metadata: Metadata = {
  title: "2027 Printable Calendars | NOVÉA ODELIS",
  description:
    "Beautiful 2027 printable calendars for your home, family, business and creative moments.",
};

export default function CalendarsPage() {
  return <CalendarShop />;
}
