import { describe, expect, it } from "vitest";
import type { NavItemDto, ProductDto } from "@dec-walls/types";
import { cleanMenu, priceParam } from "../../apps/storefront/lib/collection-page";
import { coloursOf, describeProduct, hasMeasurements, materialsOf, piecesOf, shownProductCode, sizeInName } from "../../apps/storefront/lib/product-facts";
import { hasSuitablePhoto, suitablePhotosFirst } from "../../apps/storefront/lib/product-photo";
import { relatedProducts } from "../../apps/storefront/lib/product-page";

const product = (name: string, extra: Partial<ProductDto> = {}) =>
  ({ id: name, slug: "x", name, description: null, primaryImageUrl: "/ok.jpg", productType: "wall_art", ...extra }) as ProductDto;

describe("facts read from a name", () => {
  it("reads only what the name states", () => {
    expect(materialsOf(product("Gold Acrylic Ayatul Kursi"))).toEqual(["Acrylic"]);
    expect(materialsOf(product("White Marble-Look Nesting Tables"))).toEqual([]);
    expect(materialsOf(product("Woodgrain Nesting Tables"))).toEqual([]);
    expect(coloursOf(product("Golden & Black Premium Wall Art"))).toEqual(["Gold", "Black"]);
    expect(piecesOf("Nesting Tables (Set of 3)")).toBe(3);
    expect(piecesOf("Towel Set (04-Pcs)")).toBe(4);
    expect(piecesOf("Durood Shareef 2026")).toBeNull();
    expect(sizeInName("Grand Panel 24×48 in")).toBe("24 × 48 in");
    expect(sizeInName("Durood Shareef 2026")).toBeNull();
  });

  it("prefers what the dashboard says", () => {
    expect(materialsOf(product("Acrylic Art", { material: "MDF" }))).toEqual(["MDF"]);
    expect(describeProduct(product("A", { description: "Hand finished in Lahore." }))).toBe("Hand finished in Lahore.");
  });

  it("replaces a description that only repeats the name", () => {
    const text = describeProduct(product("Barakah Acrylic Decor – 3 Piece Set", { description: "Barakah, selected for the wall art and home decor collection." }));
    expect(text).toBe("Wall art in acrylic. Sold as a set of 3.");
  });

  it("knows when a size is missing", () => {
    expect(hasMeasurements(product("Durood Shareef"))).toBe(false);
    expect(hasMeasurements(product("Table", { specs: { dimensions: "20 × 20 in" } }))).toBe(true);
  });

  it("hides codes made from the web address", () => {
    expect(shownProductCode("neck-roll-default", "neck-roll")).toBeUndefined();
    expect(shownProductCode("DW-TB-001", "neck-roll")).toBe("DW-TB-001");
  });
});

describe("photos and suggestions", () => {
  const borrowed = product("Clock", { primaryImageUrl: "https://x/dec-walls/external/pyariwalls/a.jpg" });

  it("puts unsuitable photos last", () => {
    expect(hasSuitablePhoto(product("Kids Books", { primaryImageUrl: "/home/banner-a3.jpg" }))).toBe(false);
    expect(suitablePhotosFirst([borrowed, product("B")]).map((p) => p.name)).toEqual(["B", "Clock"]);
  });

  it("suggests the closest collection first, never the product itself", () => {
    const table = product("Table");
    const other = product("Other table");
    const lamp = product("Lamp");
    const names = relatedProducts(table, [[lamp, table, other], [table, other]], [product("Neck Roll")]).map((p) => p.name);
    expect(names).toEqual(["Other table", "Lamp", "Neck Roll"]);
  });
});

describe("menu and price links", () => {
  const item = (href: string, imageUrl: string | null) => ({ id: href, label: href, href, children: [], imageUrl }) as NavItemDto;

  it("swaps borrowed menu photos and leaves the rest", () => {
    const bad = "https://x/external/pyariwalls/a.jpg";
    const [art, clocks, decor] = cleanMenu([item("/collections/canvas-and-wall-art", bad), item("/collections/wall-clocks", bad), item("/collections/home-decor", "/d.jpg")]);
    expect(art.imageUrl).toContain("csv-product-20");
    expect(clocks.imageUrl).toBeNull();
    expect(decor.imageUrl).toBe("/d.jpg");
  });

  it("ignores prices that are not numbers", () => {
    expect(priceParam("2499")).toBe(2499);
    expect(priceParam("abc")).toBeNull();
    expect(priceParam("-5")).toBeNull();
    expect(priceParam(undefined)).toBeNull();
  });
});
