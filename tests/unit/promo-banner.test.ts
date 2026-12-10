import { describe, expect, it } from "vitest";
import { parseSection, SECTION_TYPES } from "../../packages/validation/src/cms";
import { formatPromoEnd, isPromoLive } from "../../apps/storefront/lib/promo";

const valid = {
  eyebrow: "Winter sale",
  headline: "Up to 30% off framed calligraphy",
  body: "On every size, until stocks last",
  ctaLabel: "Shop the sale",
  ctaHref: "/collections/islamic-wall-art",
  imageUrl: "/home/hero-1.jpg",
  code: "WINTER30",
  endsAt: "2026-12-15T23:59:59+05:00",
  tone: "dark",
};

describe("promo_banner section", () => {
  it("is a section type", () => expect(SECTION_TYPES).toContain("promo_banner"));
  it("parses valid data", () => expect(parseSection("promo_banner", valid)).toMatchObject({ ok: true }));
  it("defaults the tone to light", () => {
    const r = parseSection("promo_banner", { ...valid, tone: undefined });
    expect(r.ok && r.data.tone).toBe("light");
  });
  it("needs a headline", () => expect(parseSection("promo_banner", { ...valid, headline: "" }).ok).toBe(false));
  it("refuses an end date that is not a date", () => expect(parseSection("promo_banner", { ...valid, endsAt: "soon" }).ok).toBe(false));
  it("defaults to the split layout", () => {
    const r = parseSection("promo_banner", valid);
    expect(r.ok && r.data.layout).toBe("split");
  });
  it("accepts the scene layout with an accent line and three points", () => {
    const r = parseSection("promo_banner", {
      ...valid,
      layout: "scene",
      accent: "Transform your space",
      features: [
        { icon: "frame", label: "Framed and ready to hang" },
        { icon: "banknote", label: "Cash on delivery" },
        { icon: "truck", label: "Delivery across Pakistan" },
      ],
    });
    expect(r).toMatchObject({ ok: true, data: { layout: "scene", accent: "Transform your space" } });
  });
  it("refuses a fourth point", () =>
    expect(parseSection("promo_banner", { ...valid, features: Array(4).fill({ icon: "gem", label: "Point" }) }).ok).toBe(false));
  it("refuses an unknown point icon", () =>
    expect(parseSection("promo_banner", { ...valid, features: [{ icon: "rocket", label: "Fast" }] }).ok).toBe(false));
  it("refuses a link to another scheme", () => expect(parseSection("promo_banner", { ...valid, ctaHref: "javascript:alert(1)" }).ok).toBe(false));
});

describe("isPromoLive", () => {
  it("is over after its end date", () =>
    expect(isPromoLive({ endsAt: "2026-12-01T00:00:00Z" }, new Date("2026-12-02"))).toBe(false));
  it("runs before its end date", () =>
    expect(isPromoLive({ endsAt: "2026-12-15T23:59:59+05:00" }, new Date("2026-12-15T12:00:00+05:00"))).toBe(true));
  it("runs without an end date", () => expect(isPromoLive({})).toBe(true));
  it("is off when hidden", () => expect(isPromoLive({ hidden: true })).toBe(false));
  it("ignores an unreadable end date", () => expect(isPromoLive({ endsAt: "nope" })).toBe(true));
  it("formats the end date for Pakistan", () => expect(formatPromoEnd("2026-12-15T23:59:59+05:00")).toBe("Ends 15 December"));
});
