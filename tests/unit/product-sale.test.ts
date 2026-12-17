import { describe, expect, it } from "vitest";
import { tagActionSchema } from "../../apps/storefront/app/api/admin/products/_sale";

const productIds = ["6f1c1f0e-3b1c-4d58-9a43-0d3a5d1f6a11"];

describe("tagActionSchema", () => {
  it("accepts whole percentages from 1 to 90", () => {
    expect(tagActionSchema.parse({ action: "discount", percent: "20", productIds })).toMatchObject({ percent: 20 });
    for (const percent of [0, 91, 12.5, "abc"]) {
      expect(tagActionSchema.safeParse({ action: "discount", percent, productIds }).success).toBe(false);
    }
  });
  it("rejects unknown actions", () => {
    expect(tagActionSchema.safeParse({ action: "delete", productIds }).success).toBe(false);
  });
});
