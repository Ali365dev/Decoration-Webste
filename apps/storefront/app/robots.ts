import { absoluteUrl } from "@/lib/seo/site-url";
import type { MetadataRoute } from "next";

// Cart, checkout, account, wishlist and search carry a noindex tag instead of a rule here:
// a blocked page can't be read, so search engines would never see the tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
