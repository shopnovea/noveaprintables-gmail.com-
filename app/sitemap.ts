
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
    "/activity-center",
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
    "/originals",
    "/artists",
    "/artists/agreement",
    // Each online coloring page (owner 12/22: get new pages found by Google).
    ...COLORING_DESIGNS.map(d => "/creative-studio/color?design=" + d.id),
    // Only once there is something on it (an empty page can hurt search).
    ...(READY_DESIGNS.length ? ["/designs"] : []),
    "/privacy-policy",
    "/terms-of-use",
    "/refund-policy",
    "/shipping-policy",
    "/contact",
    "/about",
  ];

  return paths.map(path => ({
    url: `${origin}${path}`,
  }));
}
