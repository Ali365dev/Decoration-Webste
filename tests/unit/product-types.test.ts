import { describe, expect, it } from "vitest";
import { PRODUCT_TYPES, defaultTypeForCategory, defaultTypeForSlugs, getProductType } from "../../packages/domain/src/catalog/product-types";

describe("product types", () => {
  it("unknown type reads as decor", () => expect(getProductType("nope").key).toBe("decor"));
  it("null type reads as decor", () => expect(getProductType(null).key).toBe("decor"));
  it("wall art offers Frame", () => expect(PRODUCT_TYPES.wall_art.addonGroups).toEqual(["Frame"]));
  it("other types offer no add-ons", () => expect(PRODUCT_TYPES.bedding.addonGroups).toEqual([]));
  it("maps clock categories", () => expect(defaultTypeForCategory("wall-clocks")).toBe("wall_clock"));
  it("maps bedding categories", () => expect(defaultTypeForCategory("bed-sheets")).toBe("bedding"));
  it("maps wall art categories", () => expect(defaultTypeForCategory("canvas-paintings")).toBe("wall_art"));
  it("falls back to decor", () => expect(defaultTypeForCategory("gifts")).toBe("decor"));
});

describe("defaultTypeForSlugs", () => {
  it("uses the category first", () => {
    expect(defaultTypeForSlugs(["wall-clocks", "canvas-and-wall-art"])).toBe("wall_clock");
  });

  it("falls back to a collection when there is no category", () => {
    expect(defaultTypeForSlugs([undefined, "bedding"])).toBe("bedding");
  });

  it("reads Décor & gifts when nothing matches", () => {
    expect(defaultTypeForSlugs([undefined, "dining"])).toBe("decor");
    expect(defaultTypeForSlugs([])).toBe("decor");
  });
});
