import type { MetadataRoute } from "next";

/**
 * Merchant Center disapproved products ("Unable to do quality & policy
 * checks") while Googlebot was blocked from /api/: the product pages load
 * their price, options and photos from public read-only /api/ addresses, so
 * Google couldn't see the finished page. Google's own fix is a full-site
 * crawl for Googlebot and Googlebot-Image (and AdsBot for Shopping ads).
 * Owner pages stay out; they require sign-in anyway. Other crawlers keep
 * the stricter rules.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "Googlebot", allow: "/", disallow: ["/admin"] },
      { userAgent: "Googlebot-Image", allow: "/" },
      { userAgent: "AdsBot-Google", allow: "/", disallow: ["/admin"] },
      // Merchant Center (12/26): Google's shopping checker is Storebot-Google,
      // not Googlebot. It fell under "*" and couldn't load the /api/ price and
      // options, so products said "Unable to do quality & policy checks".
      { userAgent: "Storebot-Google", allow: "/", disallow: ["/admin"] },
      { userAgent: "Google-InspectionTool", allow: "/", disallow: ["/admin"] },
      { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] },
    ],
    sitemap: "https://noveaodelis.com/sitemap.xml",
  };
}
