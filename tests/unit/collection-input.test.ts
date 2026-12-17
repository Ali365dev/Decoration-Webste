import { describe, expect, it } from "vitest";
import {
  collectionInputSchema,
  newCollectionSlug,
  planProductLinks,
} from "../../apps/storefront/app/api/admin/collections/_collection-input";

const a = "6f1c1f0e-3b1c-4d58-9a43-0d3a5d1f6a11";
const b = "7f1c1f0e-3b1c-4d58-9a43-0d3a5d1f6a12";

describe("collectionInputSchema", () => {
  it("cleans text and repeated products", () => {
    expect(collectionInputSchema.parse({ name: " Eid ", description: " ", productIds: [a, a, b] })).toEqual({
      name: "Eid",
      description: null,
      status: "published",
      productIds: [a, b],
    });
  });
  it("needs a name, an allowed status and the product list", () => {
    expect(collectionInputSchema.safeParse({ name: " ", productIds: [] }).success).toBe(false);
    expect(collectionInputSchema.safeParse({ name: "Eid", status: "active", productIds: [] }).success).toBe(false);
    // A missing list must never be read as "remove every product".
    expect(collectionInputSchema.safeParse({ name: "Eid" }).success).toBe(false);
  });
});

describe("newCollectionSlug", () => {
  it("numbers a used address and stays off the self-filling pages", () => {
    expect(newCollectionSlug("Eid Gifts", [])).toBe("eid-gifts");
    expect(newCollectionSlug("Eid Gifts", ["eid-gifts"])).toBe("eid-gifts-2");
    expect(newCollectionSlug("Sale", [])).toBe("sale-2");
    expect(() => newCollectionSlug("عید", [])).toThrow();
  });
});

describe("planProductLinks", () => {
  it("only touches what changed", () => {
    expect(planProductLinks([a], [a, b])).toEqual({ add: [b], remove: [] });
    expect(planProductLinks([a, b], [b])).toEqual({ add: [], remove: [a] });
  });
});
