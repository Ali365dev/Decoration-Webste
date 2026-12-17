import { describe, expect, it } from "vitest";
import { provinceValue } from "../../apps/storefront/lib/pakistan";

describe("provinceValue", () => {
  it("accepts the saved value or the full name, in any case", () => {
    expect(provinceValue("punjab")).toBe("punjab");
    expect(provinceValue("Khyber Pakhtunkhwa")).toBe("kpk");
    expect(provinceValue(" SINDH ")).toBe("sindh");
  });
  it("leaves an unknown region for the shopper to choose", () => {
    expect(provinceValue("Ontario")).toBe("");
    expect(provinceValue(null)).toBe("");
  });
});
