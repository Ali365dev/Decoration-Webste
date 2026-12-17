import { describe, expect, it } from "vitest";
import { listProducts, listPublishedProductLinks } from "../../packages/domain/src/catalog";
import { buildPageMetadata, isoDate, organizationJsonLd, productJsonLd } from "../../apps/storefront/lib/seo/metadata";
import { siteUrl } from "../../apps/storefront/lib/seo/site-url";
import { clampDescription, collectionDescription, fullTitle, productDescription } from "../../apps/storefront/lib/seo/text";

describe("siteUrl", () => {
  it("uses the configured domain, without a trailing slash", () => {
    expect(siteUrl("https://shop.example/", "x.vercel.app")).toBe("https://shop.example");
  });
  it("never publishes a local address from Vercel", () => {
    expect(siteUrl("http://127.0.0.1:3000", "x.vercel.app")).toBe("https://x.vercel.app");
    expect(siteUrl("http://127.0.0.1:3000", undefined)).toBe("http://127.0.0.1:3000");
  });
});

describe("titles and descriptions", () => {
  it("names the shop once, and only when it fits", () => {
    expect(fullTitle("Wall Clocks")).toBe("Wall Clocks | Dec Walls");
    expect(fullTitle("Dec Walls | Home textiles")).toBe("Dec Walls | Home textiles");
    const long = "Gold Acrylic Ayatul Kursi Wall Art Luxury Islamic Decor";
    expect(fullTitle(long)).toBe(long);
  });
  it("cuts long descriptions at a word", () => {
    const cut = clampDescription("word ".repeat(60));
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut.endsWith("word…")).toBe(true);
  });
  it("writes a description when a product has none, and keeps a good one", () => {
    expect(productDescription({ name: "Neck Roll", description: null })).toContain("Buy Neck Roll online");
    const own = "A hand-finished wooden panel with raised calligraphy, ready to hang in any room.";
    expect(productDescription({ name: "Panel", description: own })).toBe(own);
  });
  it("extends a one-line collection description", () => {
    expect(collectionDescription({ name: "Sale", description: "Shop Sale at Dec Walls." })).toMatch(/^Shop Sale at Dec Walls\. Delivery across Pakistan/);
  });
});

describe("page tags", () => {
  it("always has a canonical link and a full share image address", () => {
    const meta = buildPageMetadata({ title: "About us", path: "/pages/about" });
    expect(meta.alternates?.canonical).toMatch(/^https?:\/\/[^/]+\/pages\/about$/);
    expect(JSON.stringify(meta.openGraph)).toMatch(/"url":"https?:\/\/[^"]+\.jpg"/);
  });
  it("only adds a rating when there are reviews", () => {
    const base = { name: "A", description: "B", slug: "a", price: { amount: 1, currency: "PKR" }, imageUrls: [] };
    expect(productJsonLd(base).aggregateRating).toBeUndefined();
    expect(productJsonLd({ ...base, reviews: [{ rating: 5 }, { rating: 4 }] }).aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 2 });
  });
  it("leaves placeholder social links out", () => {
    const org = organizationJsonLd({ social: [{ href: "https://facebook.com" }, { href: "https://instagram.com/decwalls" }] });
    expect(org.sameAs).toEqual(["https://instagram.com/decwalls"]);
  });
  it("reads blog dates without moving the day", () => {
    expect(isoDate("12 November 2026")).toBe("2026-11-12");
  });
});

it("lists every published product for the sitemap", async () => {
  const { total } = await listProducts({ page: 1, pageSize: 1 });
  expect(await listPublishedProductLinks()).toHaveLength(total);
});
