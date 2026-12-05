import { describe, it, expect } from "vitest";
import { checkoutSchema, calcOrderTotals, buildOrderNumber, pickVariant, priceLine } from "../../apps/storefront/app/api/checkout/_checkout-helpers";

const validInput = {
  contact: { email: "buyer@example.com", phone: "03001234567", whatsapp: "" },
  shipping: {
    fullName: "Ali Raza",
    province: "Punjab",
    city: "Lahore",
    area: "Gulberg",
    address: "12 Main Blvd",
    instructions: "",
    phone: "",
  },
  paymentMethod: "cod" as const,
  items: [
    { id: "v-001", slug: "duvet-cover", name: "Duvet Cover", price: 3500, quantity: 1, imageUrl: null },
    { id: "v-002", slug: "pillow-case", name: "Pillow Case", price: 800, quantity: 2, imageUrl: null },
  ],
  couponCode: "",
  discount: 0,
};

describe("checkoutSchema validation", () => {
  it("accepts a valid checkout payload", () => {
    expect(() => checkoutSchema.parse(validInput)).not.toThrow();
  });

  it("rejects an empty items array", () => {
    expect(() => checkoutSchema.parse({ ...validInput, items: [] })).toThrow();
  });

  it("rejects more than 50 items", () => {
    const items = Array.from({ length: 51 }, (_, i) => ({
      id: `v-${i}`, name: "Item", price: 100, quantity: 1, imageUrl: null,
    }));
    expect(() => checkoutSchema.parse({ ...validInput, items })).toThrow();
  });

  it("rejects quantity over 100", () => {
    const items = [{ id: "v-001", name: "Item", price: 100, quantity: 101, imageUrl: null }];
    expect(() => checkoutSchema.parse({ ...validInput, items })).toThrow();
  });

  it("rejects an invalid email", () => {
    const bad = { ...validInput, contact: { ...validInput.contact, email: "not-an-email" } };
    expect(() => checkoutSchema.parse(bad)).toThrow();
  });

  it("rejects an unknown payment method", () => {
    expect(() => checkoutSchema.parse({ ...validInput, paymentMethod: "crypto" })).toThrow();
  });

  it("accepts all supported payment methods", () => {
    for (const method of ["cod", "bank", "jazzcash", "easypaisa"] as const) {
      expect(() => checkoutSchema.parse({ ...validInput, paymentMethod: method })).not.toThrow();
    }
  });
});

describe("checkout pipeline — validation + totals", () => {
  it("produces correct subtotal and free shipping above 5000", () => {
    const parsed = checkoutSchema.parse(validInput);
    const subtotal = parsed.items.reduce((s, i) => s + i.price * i.quantity, 0);
    expect(subtotal).toBe(3500 + 800 * 2); // 5100

    const { shipping, total } = calcOrderTotals(subtotal, parsed.discount);
    expect(shipping).toBe(0); // >= 5000, free
    expect(total).toBe(5100);
  });

  it("adds 200 shipping when subtotal is under 5000", () => {
    const small = { ...validInput, items: [{ id: "v-001", slug: "item", name: "Item", price: 1000, quantity: 1, imageUrl: null }] };
    const parsed = checkoutSchema.parse(small);
    const subtotal = parsed.items.reduce((s, i) => s + i.price * i.quantity, 0);
    const { shipping } = calcOrderTotals(subtotal, 0);
    expect(shipping).toBe(200);
  });

  it("caps discount at subtotal (no negative totals)", () => {
    const withDiscount = checkoutSchema.parse({ ...validInput, discount: 99999 });
    const subtotal = withDiscount.items.reduce((s, i) => s + i.price * i.quantity, 0);
    const { total } = calcOrderTotals(subtotal, withDiscount.discount);
    expect(total).toBeGreaterThanOrEqual(0);
  });

  it("generates a unique order number per checkout", () => {
    const a = buildOrderNumber();
    const b = buildOrderNumber();
    expect(a).toMatch(/^DW-/);
    expect(a).not.toBe(b);
  });
});

describe("checkoutSchema email normalisation", () => {
  it("trims and lowercases the contact email", () => {
    const parsed = checkoutSchema.parse({ ...validInput, contact: { ...validInput.contact, email: "  Ali.Raza@Example.COM " } });
    expect(parsed.contact.email).toBe("ali.raza@example.com");
  });
});

describe("pickVariant", () => {
  const v = (title: string, extra: Partial<{ isActive: boolean; isDefault: boolean; sortOrder: number; price: number }> = {}) => ({
    id: title, title, sku: title, price: 100, isActive: true, isDefault: false, sortOrder: 0, ...extra,
  });

  it("picks the active variant whose title matches the size, ignoring case", () => {
    const picked = pickVariant([v("Default", { isDefault: true, isActive: false }), v("SINGLE (60X90 IN.)"), v("DOUBLE (90X95 IN.)", { price: 18000 })], "double (90x95 in.)");
    expect(picked?.price).toBe(18000);
  });

  it("returns null when the size is not an active variant", () => {
    expect(pickVariant([v("King", { isActive: false })], "King")).toBeNull();
  });

  it("uses the default variant when no size is given", () => {
    expect(pickVariant([v("Small", { sortOrder: 0 }), v("Default", { isDefault: true, sortOrder: 1 })], undefined)?.title).toBe("Default");
  });

  it("falls back to the first active variant when the default is retired", () => {
    expect(pickVariant([v("Default", { isDefault: true, isActive: false }), v("B", { sortOrder: 2 }), v("A", { sortOrder: 1 })], undefined)?.title).toBe("A");
  });

  it("rejects a cart line without a product slug", () => {
    const bad = { ...validInput, items: [{ id: "x", name: "X", price: 1, quantity: 1, imageUrl: null }] };
    expect(() => checkoutSchema.parse(bad)).toThrow();
  });
});

describe("frame add-ons", () => {
  const variant = { id: "v", title: "16x20 in", sku: "S", price: 4500, isActive: true, isDefault: false, sortOrder: 0 };
  const frame = {
    group: "Frame",
    required: true,
    options: [
      { label: "No frame", prices: {} },
      { label: "Black", prices: { "16x20 in": 1200 } },
      { label: "Gold", prices: { "24x36 in": 2400 } },
    ],
  };

  it("legacy line without addons", () => {
    const parsed = checkoutSchema.parse(validInput);
    expect(parsed.items[0].addons).toEqual([]);
  });

  it("priceLine adds the frame price", () => {
    expect(priceLine(variant, [frame], [{ group: "Frame", label: "Black" }])).toEqual({
      ok: true,
      unitPrice: 5700,
      addons: [{ group: "Frame", label: "Black", price: 1200 }],
    });
  });

  it("priceLine rejects a frame not offered in that size", () => {
    expect(priceLine(variant, [frame], [{ group: "Frame", label: "Gold" }])).toEqual({ ok: false, reason: "not_offered" });
  });

  it("priceLine rejects a missing required frame when no frame is free", () => {
    const paidOnly = { ...frame, options: frame.options.filter((o) => o.label !== "No frame") };
    expect(priceLine(variant, [paidOnly], [])).toEqual({ ok: false, reason: "missing_required" });
  });

  it("an old cart line checks out at the variant price after frames are added to the print", () => {
    expect(priceLine(variant, [frame], [])).toEqual({ ok: true, unitPrice: 4500, addons: [{ group: "Frame", label: "No frame", price: 0 }] });
  });

  it("priceLine leaves products without add-ons at the variant price", () => {
    expect(priceLine(variant, [], [])).toEqual({ ok: true, unitPrice: 4500, addons: [] });
  });

  it("caps the number of add-on choices a line may send", () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ group: `G${i}`, label: "x" }));
    const bad = { ...validInput, items: [{ ...validInput.items[0], addons: many }] };
    expect(() => checkoutSchema.parse(bad)).toThrow();
  });
});
