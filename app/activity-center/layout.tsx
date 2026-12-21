import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Printable Activities & Cursive Writing Worksheets | NOVÉA ODELIS",
  description:
    "Explore printable puzzles, mazes, word games, beginner learning activities, seasonal worksheets and traditional cursive writing practice, all free by email at NOVÉA ODELIS.",
  alternates: {
    canonical: "https://noveaodelis.com/activity-center",
  },
  openGraph: {
    title: "Printable Activities & Cursive Worksheets | NOVÉA ODELIS",
    description:
      "Printable puzzles, brain games, learning activities and cursive handwriting worksheets. All free by email.",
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
