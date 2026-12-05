import { describe, expect, it } from "vitest";
import { fromApiProduct, toApiPayload } from "../../apps/dashboard/src/services/productMapping.js";

const apiProduct = {
  id: "p1",
  name: "Ocean",
  slug: "ocean",
  description: null,
  status: "published",
  priceAmount: "1999.00",
  compareAtAmount: null,
  material: "Canvas",
  label: "NEW IN",
  categoryId: "c1",
  collectionIds: ["k1"],
  images: [
    { url: "https://res.cloudinary.com/a.jpg", storagePath: "a", isPrimary: false, sortOrder: 0 },
    { url: "/bareeze/image-17.jpg", storagePath: null, isPrimary: true, sortOrder: 1 },
  ],
  variants: [
    { id: "v1", sku: "WP-a4", title: "A4", priceAmount: "2500.00", inventoryQuantity: 3, isDefault: true },
    { id: "v2", sku: "WP-a3", title: "A3", priceAmount: "3000.00", inventoryQuantity: 1, isDefault: false },
  ],
};

describe("fromApiProduct", () => {
  it("maps sizes and keeps category and collections", () => {
    const p = fromApiProduct(apiProduct);
    expect(p).toMatchObject({ price: 1999, categoryId: "c1", collectionIds: ["k1"], sku: "WP-a4", stock: 3 });
    expect(p.variants).toEqual([
      { id: "v1", sku: "WP-a4", size: "A4", price: 2500, stock: 3 },
      { id: "v2", sku: "WP-a3", size: "A3", price: 3000, stock: 1 },
    ]);
  });

  it("puts the primary image first and reads publicId from storagePath", () => {
    expect(fromApiProduct(apiProduct).images).toEqual([
      { url: "/bareeze/image-17.jpg", publicId: null },
      { url: "https://res.cloudinary.com/a.jpg", publicId: "a" },
    ]);
  });

  it("a product with only the default variant has no sizes", () => {
    const p = fromApiProduct({ ...apiProduct, variants: [{ id: "v", sku: "WP", title: "Default", priceAmount: "1", inventoryQuantity: 9, isDefault: true }] });
    expect(p.variants).toEqual([]);
    expect(p).toMatchObject({ sku: "WP", stock: 9 });
  });
});

describe("toApiPayload", () => {
  const form = { name: "Ocean", sku: "WP", material: "", categoryId: "c1", price: "1999", comparePrice: "0", stock: "4", status: "draft", description: "" };

  it("renames form fields to API fields", () => {
    const body = toApiPayload(form, {
      collectionIds: ["k1"],
      variants: [{ id: "v1", sku: "WP-a4", size: "A4", price: "2500", stock: "3" }],
      images: [],
    });
    expect(body).toMatchObject({
      name: "Ocean",
      priceAmount: 1999,
      compareAtAmount: 0,
      stock: 4,
      sku: "WP",
      categoryId: "c1",
      collectionIds: ["k1"],
      variants: [{ title: "A4", priceAmount: 2500, inventoryQuantity: 3, sku: "WP-a4" }],
    });
  });

  it("drops sizes with no name", () => {
    expect(toApiPayload(form, { collectionIds: [], variants: [{ size: "", price: "1", stock: 0 }], images: [] }).variants).toEqual([]);
  });

  it("passes existing image paths through untouched and marks the first as primary", () => {
    const images = [{ url: "/bareeze/image-17.jpg", publicId: null }, { url: "https://res.cloudinary.com/b.jpg", publicId: "b" }];
    expect(toApiPayload(form, { collectionIds: [], variants: [], images }).images).toEqual([
      { url: "/bareeze/image-17.jpg", publicId: null, isPrimary: true },
      { url: "https://res.cloudinary.com/b.jpg", publicId: "b", isPrimary: false },
    ]);
  });
});

describe("product attributes mapping", () => {
  const form = { name: "Ayat ul Kursi", description: "", status: "published", price: 3500, comparePrice: 0, material: "", sku: "AK", stock: 0, categoryId: "" };
  const sizes = [
    { size: "12x16 in", price: 3500, stock: 1 },
    { size: "24x36 in", price: 7500, stock: 1 },
  ];

  it("sends type, option name, specs and frames priced per size", () => {
    const body = toApiPayload(form, {
      collectionIds: [],
      variants: sizes,
      images: [],
      attributes: {
        productType: "wall_art",
        optionLabel: "Size",
        specs: { material: "Canvas", hanging: "", bogus: "x" },
        frames: [
          { label: "No frame", prices: {} },
          { label: "Black", prices: { "12x16 in": "800", "24x36 in": "", "30x40 in": "2000" } },
        ],
      },
    });
    expect(body.productType).toBe("wall_art");
    expect(body.optionLabel).toBe("Size");
    expect(body.specs).toEqual({ material: "Canvas", hanging: "" });
    expect(body.addons).toEqual([
      { group: "Frame", required: true, options: [{ label: "No frame", prices: {} }, { label: "Black", prices: { "12x16 in": 800 } }] },
    ]);
  });

  it("sends no frames for a type without them", () => {
    const body = toApiPayload(form, { collectionIds: [], variants: sizes, images: [], attributes: { productType: "bedding", optionLabel: "", specs: {}, frames: [{ label: "Black", prices: {} }] } });
    expect(body.addons).toEqual([]);
    expect(body.optionLabel).toBeNull();
  });

  it("keeps the old payload when no attributes are given", () => {
    const body = toApiPayload(form, { collectionIds: [], variants: sizes, images: [] });
    expect("addons" in body).toBe(false);
    expect("specs" in body).toBe(false);
  });

  it("reads attributes from the API", () => {
    const p = fromApiProduct({ ...apiProduct, productType: "wall_art", optionLabel: "Size", specs: { material: "Canvas" }, addons: [{ group: "Frame", required: true, options: [{ label: "Black", prices: { "12x16 in": 800 } }] }] });
    expect(p.productType).toBe("wall_art");
    expect(p.specs).toEqual({ material: "Canvas" });
    expect(p.frames).toEqual([{ label: "Black", prices: { "12x16 in": "800" } }]);
  });
});

describe("dashboard product types", () => {
  it("defaults a type from the category slug", async () => {
    const { defaultTypeForCategory, PRODUCT_TYPES } = await import("../../apps/dashboard/src/views/catalog/products/productTypes.js");
    expect(defaultTypeForCategory("acrylic-wall-clocks")).toBe("wall_clock");
    expect(defaultTypeForCategory("islamic-wall-art")).toBe("wall_art");
    expect(PRODUCT_TYPES.wall_art.addonGroups).toEqual(["Frame"]);
  });
});

describe("dashboard product types stay in step with the domain", () => {
  it("has the same types, labels, add-ons and spec fields", async () => {
    const dash = await import("../../apps/dashboard/src/views/catalog/products/productTypes.js");
    const domain = await import("../../packages/domain/src/catalog/product-types");
    expect(dash.PRODUCT_TYPES).toEqual(domain.PRODUCT_TYPES);
    for (const slug of ["mirror-wall-art", "table-runners", "led-lamps", "tables-consoles", "gifts"]) {
      expect(dash.defaultTypeForCategory(slug)).toBe(domain.defaultTypeForCategory(slug));
    }
  });
});

describe("frame table starter", () => {
  it("starts with No frame only, so no frame is ever sold at Rs 0 by accident", async () => {
    const { STARTER_FRAMES } = await import("../../apps/dashboard/src/views/catalog/products/frameRows.js");
    expect(STARTER_FRAMES).toEqual([{ label: "No frame", prices: {} }]);
  });
});
