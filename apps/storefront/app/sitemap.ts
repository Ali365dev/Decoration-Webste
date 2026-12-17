import { listCollections, listPublishedProductLinks } from "@dec-walls/domain/catalog";
import { isoDate } from "@/lib/seo/metadata";
import { absoluteUrl } from "@/lib/seo/site-url";
import { BLOG_POSTS } from "@/lib/site-content";
import type { MetadataRoute } from "next";

// Without this the sitemap is fixed at build time and misses products added from the dashboard.
export const revalidate = 3600;

const INFO_PAGES = [
  "/pages/about",
  "/pages/catalogues",
  "/pages/contact",
  "/pages/faqs",
  "/pages/store-locator",
  "/pages/track-order",
  "/pages/returns",
  "/pages/privacy",
  "/pages/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections] = await Promise.all([listPublishedProductLinks(), listCollections()]);

  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    ...collections.map((c) => ({
      url: absoluteUrl(`/collections/${c.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((p) => ({
      url: absoluteUrl(`/products/${p.slug}`),
      lastModified: p.updatedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { url: absoluteUrl("/blogs"), changeFrequency: "weekly", priority: 0.5 },
    ...BLOG_POSTS.map((post) => ({
      url: absoluteUrl(`/blogs/${post.slug}`),
      lastModified: isoDate(post.date),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
    ...INFO_PAGES.map((path) => ({ url: absoluteUrl(path), changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
