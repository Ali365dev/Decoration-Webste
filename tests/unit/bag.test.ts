import { describe, expect, it } from "vitest";
import { addLine, parseSlugs, restoreLine, toggleSlug } from "../../apps/storefront/lib/bag";
import { whatsappLink } from "../../apps/storefront/lib/store-facts";

const line = (slug: string, quantity = 1, size?: string) => ({ id: [slug, size].filter(Boolean).join("|"), slug, quantity, size });

describe("bag lines", () => {
  it("adds to a matching line", () => expect(addLine([line("a", 2)], line("a", 3))).toEqual([line("a", 5)]));
  it("keeps another size on its own line", () => expect(addLine([line("a", 1, "S")], line("a", 1, "M"))).toHaveLength(2));
  it("stops at 100, the most checkout accepts", () => expect(addLine([line("a", 99)], line("a", 5))[0].quantity).toBe(100));
  it("buy now sets the quantity, so pressing it twice does not double it", () => {
    const once = addLine([], line("a", 2), { replace: true });
    expect(addLine(once, line("a", 2), { replace: true })).toEqual([line("a", 2)]);
  });
  it("undo puts a line back where it was", () =>
    expect(restoreLine([line("a"), line("c")], line("b"), 1).map((i) => i.slug)).toEqual(["a", "b", "c"]));
  it("undo merges with the same line added again meanwhile", () =>
    expect(restoreLine([line("a", 1)], line("a", 2), 0)).toEqual([line("a", 3)]));
});

describe("saved products", () => {
  it("saves newest first and removes on a second press", () => {
    expect(toggleSlug(["a"], "b")).toEqual(["b", "a"]);
    expect(toggleSlug(["b", "a"], "b")).toEqual(["a"]);
  });
  it("reads damaged storage as empty", () => {
    expect(parseSlugs("{oops")).toEqual([]);
    expect(parseSlugs('{"a":1}')).toEqual([]);
    expect(parseSlugs('["a",3,"a","",null,"b"]')).toEqual(["a", "b"]);
    expect(parseSlugs(null)).toEqual([]);
  });
});

describe("WhatsApp link", () => {
  it("is absent without a usable number", () => {
    expect(whatsappLink(undefined, "Hi")).toBeNull();
    expect(whatsappLink("123", "Hi")).toBeNull();
  });
  it("turns a local number into an international one", () =>
    expect(whatsappLink("0311-9998877", "Is this available?")).toBe("https://wa.me/923119998877?text=Is%20this%20available%3F"));
  it("keeps an international number", () => expect(whatsappLink("+92 311 9998877", "Hi")).toBe("https://wa.me/923119998877?text=Hi"));
});
