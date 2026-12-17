import type { Metadata } from "next";
import { absoluteUrl, siteUrl } from "./site-url";
import { SITE_NAME, clampDescription, fullTitle } from "./text";

/** Shown when a page without its own picture is shared. */
const DEFAULT_SHARE_IMAGE = "/home/hero-3.jpg";

/** For pages that should stay out of search results but whose links may still be followed. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: true };

export function buildPageMetadata(input: {
  title: string;
  description?: string | null;
  path?: string;
  imageUrl?: string | null;
  type?: "website" | "article";
  publishedTime?: string;
}): Metadata {
  const url = absoluteUrl(input.path ?? "/");
  const title = fullTitle(input.title);
  const description = input.description ? clampDescription(input.description) : undefined;
  const images = [{ url: absoluteUrl(input.imageUrl || DEFAULT_SHARE_IMAGE), alt: input.title }];
  const shared = { title, description, url, images, siteName: SITE_NAME, locale: "en_PK" };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph:
      input.type === "article"
        ? { ...shared, type: "article", publishedTime: input.publishedTime }
        : { ...shared, type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function productJsonLd(product: {
  name: string;
  description: string;
  slug: string;
  sku?: string;
  price: { amount: number; currency: string };
  imageUrls: string[];
  reviews?: { rating: number }[];
}) {
  const url = absoluteUrl(`/products/${product.slug}`);
  const reviews = product.reviews ?? [];
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.imageUrls.length ? product.imageUrls.map(absoluteUrl) : undefined,
    sku: product.sku,
    brand: { "@type": "Brand", name: SITE_NAME },
    url,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: product.price.currency,
      price: product.price.amount,
      // No availability until stock is tracked: the catalogue has no real quantities yet.
    },
    // Only real, approved reviews. Search engines reject a rating with no reviews behind it.
    aggregateRating: reviews.length
      ? {
          "@type": "AggregateRating",
          ratingValue: Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)),
          reviewCount: reviews.length,
        }
      : undefined,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** The shop itself, for the home page. */
export function organizationJsonLd(contact: { email?: string; phone?: string; social?: { href: string }[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    // No logo yet: public/home/logo.svg shows another brand's name. Add one once the file is Dec Walls' own.
    email: contact.email || undefined,
    telephone: contact.phone || undefined,
    // A link to a network's own front page (the placeholder) says nothing about this shop.
    sameAs: (contact.social ?? []).map((s) => s.href).filter((href) => /^https?:\/\/[^/]+\/[^/?#]+/.test(href)),
  };
}

export function webSiteJsonLd() {
  return { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") };
}

export function articleJsonLd(post: { title: string; excerpt: string; slug: string; image: string; publishedTime: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: absoluteUrl(post.image),
    datePublished: post.publishedTime,
    mainEntityOfPage: absoluteUrl(`/blogs/${post.slug}`),
    author: { "@type": "Organization", name: SITE_NAME, url: siteUrl() },
    publisher: { "@type": "Organization", name: SITE_NAME },
  };
}

/** "12 November 2026" → "2026-11-12", without the time zone moving the day. */
export function isoDate(date: string): string {
  return new Date(`${date} UTC`).toISOString().slice(0, 10);
}
