
import type { MetadataRoute } from "next";
import { COLORING_DESIGNS } from "../lib/coloring-designs";
import { READY_DESIGNS } from "../lib/ready-designs";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = "https://noveaodelis.com";

  const paths = [
    "/",
    "/coloring-pages",
    "/animal-coloring",
    "/cozy-coloring",
    "/nature-coloring",
    "/holiday-coloring",
    "/holiday/christmas",
    "/coloring-pages?collection=thanksgiving",
    "/coloring-pages?collection=cozy",
    "/coloring-pages?collection=ocean",
    "/coloring-pages?collection=farm",
    "/coloring-pages?collection=woodland",
    "/coloring-pages?collection=flowers",
    "/activity-center",
    "/activity-center?collection=activity_puzzles_and_mazes",
    "/activity-center?collection=activity_little_learners",
    "/activity-center?collection=activity_word_fun",
    "/activity-center?collection=activity_creative_activities",
    "/activity-center?collection=activity_seasonal_fun",
    "/activity-center?collection=activity_brain_games",
    "/cursive-writing-practice",
    "/calendars",
    "/creative-studio",
    "/creative-studio/gallery",
    "/creative-studio/products",
    "/gift-ideas",
    "/free-printables",
    "/free-coloring-pages",
    "/bulk-orders",
    "/valentines-day-gifts",
    "/artists",
    "/artists/agreement",
    // Each online coloring page (owner 12/22: get new pages found by Google).
    ...COLORING_DESIGNS.map(d => "/creative-studio/color?design=" + d.id),
    // Only once there is something on it (an empty page can hurt search).
    ...(READY_DESIGNS.length ? ["/designs"] : []),
    "/privacy-policy",
    "/terms-of-use",
    "/refund-policy",
  ];

  return paths.map(path => ({
    url: `${origin}${path}`,
  }));
}
