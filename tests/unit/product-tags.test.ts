import { describe, expect, it } from "vitest";
import { percentOff, fromApiProduct, toApiPayload } from "../../apps/dashboard/src/services/productMapping.js";
import { productTags } from "../../apps/storefront/lib/product-tags";

const rs = (amount: number) => ({ amount, currency: "PKR" });
const tags = (label: string | null, price: number, was: number | null) =>
  productTags({ label, price: rs(price), compareAtPrice: was === null ? null : rs(was) });

describe("productTags", () => {
  it("works the sale tag out from the prices, not the saved text", () => {
    expect(tags("-10%", 7490, 8490)).toEqual({ isNew: false, percentOff: 12 });
  });
  it("can be new and on sale at once", () => {
    expect(tags("NEW IN", 750, 1000)).toEqual({ isNew: true, percentOff: 25 });
  });
  it("is not on sale when the old price is missing, equal or lower", () => {
    for (const was of [null, 1000, 900]) expect(tags(null, 1000, was).percentOff).toBeNull();
  });
  it("never shows -0%", () => {
    expect(tags(null, 9990, 10000).percentOff).toBe(1);
  });
});

describe("dashboard", () => {
  it("shows the same percentage as the store", () => {
    expect(percentOff("7490.00", "8490.00")).toBe(12);
    expect(percentOff("1000", "")).toBeNull();
  });
  it("reads the New tag and sends it back", () => {
    const product = fromApiProduct({ id: "p", name: "A", label: "NEW IN", priceAmount: "10", compareAtAmount: null });
    expect(product.isNew).toBe(true);
    const extra = { collectionIds: [], variants: [], images: [] };
    expect(toApiPayload({ isNew: false }, extra)).toMatchObject({ isNew: false });
    expect(toApiPayload({}, extra)).not.toHaveProperty("isNew");
  });
});
