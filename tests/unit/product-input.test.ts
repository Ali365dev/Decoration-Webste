import { describe, expect, it } from "vitest";
import {
  productInputSchema,
  slugify,
  nextFreeSlug,
  buildVariantRows,
  planVariantChanges,
  variantOldPrice,
  InputError,
  type ProductInput,
} from "../../apps/storefront/app/api/admin/products/_product-input";

const base = {
  name: "Ocean Blue",
  description: null,
  priceAmount: 1999,
  compareAtAmount: null,
  material: null,
  sku: "WP",
  stock: 5,
  categoryId: null,
};
const parse = (over: Record<string, unknown> = {}) => productInputSchema.parse({ ...base, ...over }) as ProductInput;

describe("productInputSchema", () => {
  it("turns compareAtAmount 0 into null and fills defaults", () => {
    const p = parse({ compareAtAmount: 0 });
    expect(p.compareAtAmount).toBeNull();
    expect(p.status).toBe("draft");
    expect(p.collectionIds).toEqual([]);
    expect(p.variants).toEqual([]);
    expect(p.images).toEqual([]);
  });

  it("rejects zero price, negative stock and unknown status", () => {
    expect(() => parse({ priceAmount: 0 })).toThrow();
    expect(() => parse({ stock: -1 })).toThrow();
    expect(() => parse({ status: "deleted" })).toThrow();
  });

  it("rejects an old price that is not higher than the price", () => {
    expect(() => parse({ compareAtAmount: 1999 })).toThrow();
    expect(parse({ compareAtAmount: 2500 }).compareAtAmount).toBe(2500);
  });

  it("leaves isNew out when the form does not send it", () => {
    expect(parse().isNew).toBeUndefined();
    expect(parse({ isNew: true }).isNew).toBe(true);
  });

  it("accepts numeric strings from form inputs", () => {
    expect(parse({ priceAmount: "2500", stock: "3" })).toMatchObject({ priceAmount: 2500, stock: 3 });
  });
});

describe("slugs", () => {
  it("slugify lowercases and dashes non-alphanumerics", () => {
    expect(slugify('Ocean Blue 24×36"')).toBe("ocean-blue-24-36");
  });

  it("nextFreeSlug picks the first free suffix", () => {
    expect(nextFreeSlug("wall", ["wall", "wall-2"])).toBe("wall-3");
    expect(nextFreeSlug("wall", [])).toBe("wall");
  });
});

describe("buildVariantRows", () => {
  it("makes one default row when there are no sizes", () => {
    expect(buildVariantRows(parse())).toEqual([
      { sku: "WP", title: "Default", priceAmount: "1999", inventoryQuantity: 5, isDefault: true, sortOrder: 0, isActive: true },
    ]);
  });

  it("makes one row per size with derived SKUs, first is default", () => {
    const rows = buildVariantRows(
      parse({ variants: [{ title: "A4", priceAmount: 2500, inventoryQuantity: 3 }, { title: "A3", priceAmount: 3000, inventoryQuantity: 1 }] }),
    );
    expect(rows.map((r) => r.sku)).toEqual(["WP-a4", "WP-a3"]);
    expect(rows.map((r) => r.isDefault)).toEqual([true, false]);
    expect(rows.map((r) => r.sortOrder)).toEqual([0, 1]);
  });

  it("throws InputError when two sizes share a SKU", () => {
    const input = parse({
      variants: [
        { title: "A4", priceAmount: 1, inventoryQuantity: 0, sku: "X" },
        { title: "A3", priceAmount: 1, inventoryQuantity: 0, sku: "X" },
      ],
    });
    expect(() => buildVariantRows(input)).toThrow(InputError);
  });
});

describe("planVariantChanges", () => {
  it("updates matches, inserts new, deactivates missing — by SKU", () => {
    const rows = buildVariantRows(
      parse({ variants: [{ title: "B", priceAmount: 1, inventoryQuantity: 0, sku: "B" }, { title: "C", priceAmount: 1, inventoryQuantity: 0, sku: "C" }] }),
    );
    const plan = planVariantChanges([{ id: "1", sku: "A" }, { id: "2", sku: "B" }], rows);
    expect(plan.update.map((u) => [u.id, u.row.sku])).toEqual([["2", "B"]]);
    expect(plan.insert.map((r) => r.sku)).toEqual(["C"]);
    expect(plan.deactivate).toEqual(["1"]);
  });
});

describe("product attributes input", () => {
  const sizes = [
    { title: "12x16 in", priceAmount: 3500, inventoryQuantity: 2 },
    { title: "24x36 in", priceAmount: 7500, inventoryQuantity: 1 },
  ];
  const frame = (prices: Record<string, number>) => [
    { group: "Frame", required: true, options: [{ label: "No frame", prices: {} }, { label: "Black", prices }] },
  ];

  it("accepts a frame priced for submitted sizes", () => {
    const p = parse({ productType: "wall_art", variants: sizes, addons: frame({ "12x16 in": 800, "24x36 in": 1800 }) });
    expect(p.addons?.[0].options[1].prices).toEqual({ "12x16 in": 800, "24x36 in": 1800 });
    expect(p.productType).toBe("wall_art");
  });

  it("rejects a frame price keyed by a size the product does not have", () => {
    expect(() => parse({ variants: sizes, addons: frame({ "30x40 in": 2000 }) })).toThrow();
  });

  it("accepts Default as a size key for products without sizes", () => {
    expect(() => parse({ addons: frame({ Default: 900 }) })).not.toThrow();
  });

  it("rejects a negative frame price", () => {
    expect(() => parse({ variants: sizes, addons: frame({ "12x16 in": -5 }) })).toThrow();
  });

  it("drops empty spec values and trims the rest", () => {
    const p = parse({ specs: { fabric: "  Cotton ", care: "", threadCount: "   " } });
    expect(p.specs).toEqual({ fabric: "Cotton" });
  });

  it("rejects an unknown product type", () => {
    expect(() => parse({ productType: "spaceship" })).toThrow();
  });

  it("leaves attributes untouched when an older form does not send them", () => {
    const p = parse();
    expect(p.specs).toBeUndefined();
    expect(p.addons).toBeUndefined();
    expect(p.productType).toBeUndefined();
  });
});

describe("variantOldPrice", () => {
  const sale = parse({ priceAmount: 800, compareAtAmount: 1000 });
  it("gives the product's old price to sizes at the product's price", () => {
    expect(variantOldPrice(sale, { priceAmount: "800" }, null)).toBe("1000");
  });
  it("keeps another size's own old price only while it is higher", () => {
    expect(variantOldPrice(sale, { priceAmount: "1600" }, "2000.00")).toBe("2000.00");
    expect(variantOldPrice(sale, { priceAmount: "2100" }, "2000.00")).toBeNull();
  });
  it("clears old prices when the sale ends", () => {
    expect(variantOldPrice(parse({ compareAtAmount: null }), { priceAmount: "1600" }, "2000.00")).toBeNull();
  });
});
