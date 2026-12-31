import { describe, expect, it } from "vitest";
import type { CmsBlockDto, ProductDto } from "@dec-walls/types";
import { defaultHomePage } from "@dec-walls/domain/cms/defaults";
import { badgePercent, bestDiscount, featuredProducts, newLandingBlocks } from "../../apps/storefront/lib/landing-content";
import { readableName } from "../../apps/storefront/lib/readable-name";

const block = (type: string, sortOrder: number, data: Record<string, unknown>) =>
  ({ id: `${type}-${sortOrder}`, type, sortOrder, data }) as CmsBlockDto;

const product = (name: string, photo: string, price = 100, was?: number) =>
  ({
    name,
    primaryImageUrl: photo,
    price: { amount: price, currency: "PKR" },
    compareAtPrice: was ? { amount: was, currency: "PKR" } : null,
  }) as ProductDto;

const slide = (heading: string, ctaHref = "/collections/new-in") => ({ image: "/a.jpg", heading, ctaHref });

describe("newLandingBlocks", () => {
  const saved = [
    block("trust_badges", 130, { items: [] }),
    block("hero", 10, { slides: [slide("Wall Art"), slide("Candle Fort"), slide("Bedding", "/collections/eid")] }),
    block("announcement", 20, { messages: ["Hello"] }),
    block("banner", 30, { tiles: [{ label: "Bedding", href: "/b", image: "/b.jpg" }, { label: "Canvas & Wall Art", href: "/w", image: "/w.jpg" }] }),
    block("announcement", 60, { messages: ["NEW ARRIVAL", "dfsfsdf"] }),
  ];
  const result = newLandingBlocks({ blocks: saved });

  it("puts trust facts under the hero and wall art after the categories", () => {
    expect(result.map((b) => b.type)).toEqual(["hero", "announcement", "trust_badges", "banner", "collection_tabs", "shop_by_room", "custom_piece", "customer_care"]);
  });

  it("links slides to what they show, but keeps a link chosen in the dashboard", () => {
    const slides = result[0].data.slides as { heading: string; ctaHref: string }[];
    expect(slides.map((s) => s.ctaHref)).toEqual(["/collections/canvas-and-wall-art", "/collections/home-decor", "/collections/eid"]);
    expect(slides[1].heading).not.toMatch(/fort/i);
  });

  it("leads the categories with wall art and leaves the saved page untouched", () => {
    expect((result[3].data.tiles as { label: string }[]).map((t) => t.label)).toEqual(["Wall Art", "Bedding"]);
    expect((saved[1].data.slides as { heading: string }[])[1].heading).toBe("Candle Fort");
  });

  it("drops sample reviews and keeps real ones", () => {
    const sample = defaultHomePage.blocks.find((b) => b.type === "customer_reviews")!;
    const reviewsOf = (saved: CmsBlockDto) =>
      newLandingBlocks({ blocks: [saved] }).find((b) => b.type === "customer_reviews")!.data;
    expect(reviewsOf(sample)).toMatchObject({ heading: "Let customers speak for us", reviews: [] });
    const real = block("customer_reviews", 1, { heading: "Kind words", reviews: [{ quote: "Lovely frame." }] });
    expect(reviewsOf(real)).toMatchObject({ heading: "Kind words", reviews: [{ quote: "Lovely frame." }] });
  });
});

describe("products and badges", () => {
  it("features only products with a suitable photo", () => {
    const kept = featuredProducts([
      product("Durood Shareef", "https://x/products/csv/csv-product-21.jpg"),
      product("Plaque", "https://x/external/pyariwalls/ad.jpg"),
      product("Coverlet", "https://x/home/sale-3.jpg"),
      product("Floral stool", "https://x/home/sale-3.jpg"),
      product("No photo", ""),
    ]);
    expect(kept.map((p) => p.name)).toEqual(["Durood Shareef", "Floral stool"]);
  });

  it("reads promised and real discounts", () => {
    expect(badgePercent("50%*")).toBe(50);
    expect(badgePercent("New")).toBeNull();
    expect(bestDiscount([product("a", "x", 90, 100), product("b", "x", 100)])).toBe(10);
  });

  it("writes capitalised names in normal case only", () => {
    expect(readableName("BED IN A BAG")).toBe("Bed in a Bag");
    expect(readableName("TOWEL SET (04-PCS)")).toBe("Towel Set (04-Pcs)");
    expect(readableName("The Aurelia Glow – LED Lamp")).toBe("The Aurelia Glow – LED Lamp");
  });
});
