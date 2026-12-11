import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Printable Activities & Cursive Writing Worksheets | NOVÉA ODELIS",
  description:
    "Explore printable puzzles, mazes, word games, beginner learning activities, seasonal worksheets and traditional cursive writing practice. Build an affordable PDF activity bundle at NOVÉA ODELIS.",
  alternates: {
    canonical: "https://noveaodelis.com/activity-center",
  },
  openGraph: {
    title: "Printable Activities & Cursive Worksheets | NOVÉA ODELIS",
    description:
      "Printable puzzles, brain games, learning activities and cursive handwriting worksheets. Choose your favorites and build a printable PDF bundle.",
    url: "https://noveaodelis.com/activity-center",
    type: "website",
  },
};

export default function ActivityCenterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
