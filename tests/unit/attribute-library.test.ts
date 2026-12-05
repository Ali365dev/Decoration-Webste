import { describe, expect, it } from "vitest";
import {
  ATTRIBUTE_LIBRARY_KEY,
  DEFAULT_ATTRIBUTE_LIBRARY,
  attributeLibrarySchema,
  mergeIntoLibrary,
  normalizeValues,
  parseAttributeLibrary,
} from "../../packages/domain/src/catalog/attribute-library";
import { PRODUCT_TYPE_KEYS } from "../../packages/domain/src/catalog/product-types";

describe("attribute library", () => {
  it("is stored under one settings key", () => expect(ATTRIBUTE_LIBRARY_KEY).toBe("catalog.attributes"));

  it("has a starter list for every type and every spec field", () => {
    for (const key of PRODUCT_TYPE_KEYS) {
      expect(DEFAULT_ATTRIBUTE_LIBRARY[key].sizes).toBeInstanceOf(Array);
      expect(DEFAULT_ATTRIBUTE_LIBRARY[key].frames).toBeInstanceOf(Array);
    }
    expect(DEFAULT_ATTRIBUTE_LIBRARY.wall_art.specs.orientation).toEqual(["Portrait", "Landscape", "Square"]);
    expect(DEFAULT_ATTRIBUTE_LIBRARY.wall_art.frames[0]).toBe("No frame");
  });

  it("only wall art has frames", () => {
    expect(DEFAULT_ATTRIBUTE_LIBRARY.bedding.frames).toEqual([]);
  });

  it("trims, drops blanks and removes case-insensitive duplicates, keeping the first spelling", () =>
    expect(normalizeValues([" Canvas ", "canvas", "", "Acrylic", "  "])).toEqual(["Canvas", "Acrylic"]));

  it("fills missing types and fields from the starter library", () => {
    const lib = parseAttributeLibrary({ wall_art: { sizes: ["A4"], frames: [], specs: { material: ["Canvas"] } } });
    expect(lib.wall_art.sizes).toEqual(["A4"]);
    expect(lib.wall_art.frames).toEqual([]);
    expect(lib.wall_art.specs.material).toEqual(["Canvas"]);
    expect(lib.wall_art.specs.orientation).toEqual(DEFAULT_ATTRIBUTE_LIBRARY.wall_art.specs.orientation);
    expect(lib.bedding).toEqual(DEFAULT_ATTRIBUTE_LIBRARY.bedding);
  });

  it("reads bad data as the starter library", () => expect(parseAttributeLibrary("nope")).toEqual(DEFAULT_ATTRIBUTE_LIBRARY));

  it("drops spec keys the type does not have", () => {
    const lib = parseAttributeLibrary({ bedding: { sizes: [], frames: [], specs: { movement: ["Quartz"] } } });
    expect(lib.bedding.specs).not.toHaveProperty("movement");
  });

  it("adds values typed on a product and reports the change", () => {
    const lib = parseAttributeLibrary({});
    const { library, changed } = mergeIntoLibrary(lib, "wall_art", {
      sizes: ["30x40 in"],
      frames: ["Walnut"],
      specs: { material: "Brushed metal", orientation: "landscape" },
    });
    expect(changed).toBe(true);
    expect(library.wall_art.sizes).toContain("30x40 in");
    expect(library.wall_art.frames).toContain("Walnut");
    expect(library.wall_art.specs.material).toContain("Brushed metal");
    expect(library.wall_art.specs.orientation).toEqual(["Portrait", "Landscape", "Square"]);
  });

  it("reports no change when every value is already listed", () => {
    const lib = parseAttributeLibrary({});
    expect(mergeIntoLibrary(lib, "wall_art", { sizes: [], frames: ["Black"], specs: { orientation: "Portrait" } }).changed).toBe(false);
  });

  it("ignores spec keys outside the type and Default as a size", () => {
    const lib = parseAttributeLibrary({});
    const { library } = mergeIntoLibrary(lib, "bedding", { sizes: ["Default"], frames: ["Black"], specs: { movement: "Quartz" } });
    expect(library.bedding.sizes).not.toContain("Default");
    expect(library.bedding.frames).toEqual([]);
    expect(library.bedding.specs).not.toHaveProperty("movement");
  });

  it("refuses a list that is too long or a value that is too long", () => {
    const tooMany = Array.from({ length: 101 }, (_, i) => `v${i}`);
    expect(attributeLibrarySchema.safeParse({ decor: { sizes: tooMany, frames: [], specs: {} } }).success).toBe(false);
    expect(attributeLibrarySchema.safeParse({ decor: { sizes: ["x".repeat(61)], frames: [], specs: {} } }).success).toBe(false);
  });
});
