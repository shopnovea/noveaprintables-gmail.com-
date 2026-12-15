import type { MetadataRoute } from "next";

/**
 * Merchant Center needs explicit Googlebot and Googlebot-Image permissions
 * to verify product landing pages and product images.
 * The store's customer-facing catalog is public; private API endpoints
 * remain disallowed to crawlers. Allow only public, read-only variant
 * availability/price lookups used by the product pages.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "Googlebot",
        allow: ["/", "/api/merch-availability", "/api/catalog-retail-prices"],
        disallow: ["/api/", "/admin"],
      },
      {
        userAgent: "Googlebot-Image",
        allow: "/",
        disallow: ["/api/", "/admin"],
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin"],
      },
    ],
    sitemap: "https://noveaodelis.com/sitemap.xml",
  };
}
