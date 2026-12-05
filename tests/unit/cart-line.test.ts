import { describe, expect, it } from "vitest";
import { describeAddons, lineKey } from "../../apps/storefront/lib/cart-line";

describe("cart lines", () => {
  it("the same print in two frames is two lines", () =>
    expect(lineKey("p", "16x20 in", [{ group: "Frame", label: "Black" }])).not.toBe(
      lineKey("p", "16x20 in", [{ group: "Frame", label: "Gold" }]),
    ));
  it("no add-ons and an empty list are the same line", () =>
    expect(lineKey("p", undefined, undefined)).toBe(lineKey("p", undefined, [])));
  it("two sizes are two lines", () => expect(lineKey("p", "S", [])).not.toBe(lineKey("p", "M", [])));
  it("describes a frame", () => expect(describeAddons([{ group: "Frame", label: "Black" }])).toBe("Black frame"));
  it("keeps No frame as it is", () => expect(describeAddons([{ group: "Frame", label: "No frame" }])).toBe("No frame"));
  it("describes nothing for no add-ons", () => expect(describeAddons(undefined)).toBe(""));
});

describe("normalizeCart", () => {
  it("merges an old saved line with a new line for the same size", async () => {
    const { normalizeCart } = await import("../../apps/storefront/lib/cart-line");
    const saved = [
      { id: "khaise-DOUBLE (90X95 IN.)", slug: "khaise", size: "DOUBLE (90X95 IN.)", quantity: 1, price: 18000 },
      { id: "khaise|DOUBLE (90X95 IN.)", slug: "khaise", size: "DOUBLE (90X95 IN.)", quantity: 2, price: 18000 },
      { id: "clock", slug: "clock", quantity: 1, price: 4000 },
    ];
    expect(normalizeCart(saved)).toEqual([
      { id: "khaise|DOUBLE (90X95 IN.)", slug: "khaise", size: "DOUBLE (90X95 IN.)", quantity: 3, price: 18000 },
      { id: "clock", slug: "clock", quantity: 1, price: 4000 },
    ]);
  });

  it("drops lines without a product slug", async () => {
    const { normalizeCart } = await import("../../apps/storefront/lib/cart-line");
    expect(normalizeCart([{ id: "x", quantity: 1 }, null])).toEqual([]);
  });
});
