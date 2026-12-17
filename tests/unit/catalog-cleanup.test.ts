import { describe, expect, it } from "vitest";
import { replacementCollection } from "../../apps/storefront/lib/collection-redirects";
// @ts-expect-error plain script without types
import { CATEGORIES, COLLECTIONS, MENU, NEW_CATEGORY, cleanSection } from "../../scripts/catalog-cleanup.mjs";

type Item = { href: string; children: Item[] };
const hrefs = (items: Item[]): string[] => items.flatMap((i) => [i.href, ...hrefs(i.children)]);
const slug = (href: string) => href.replace("/collections/", "");

describe("catalog cleanup", () => {
  it("keeps 10 collections and 50 categories", () => {
    expect(Object.keys(COLLECTIONS)).toHaveLength(10);
    expect(Object.keys(CATEGORIES)).toHaveLength(50);
    for (const c of Object.values(NEW_CATEGORY)) expect(CATEGORIES).toHaveProperty(c as string);
  });

  it("forwards every merged collection to a kept one and never forwards a kept one", () => {
    for (const [, from] of Object.values(COLLECTIONS) as [string, string[]][]) {
      for (const s of from) expect(COLLECTIONS).toHaveProperty(replacementCollection(s) ?? "missing");
    }
    for (const s of Object.keys(COLLECTIONS)) expect(replacementCollection(s)).toBeUndefined();
    expect(replacementCollection("never-existed")).toBeUndefined();
  });

  it("links the menu only to kept collections", () => {
    for (const h of hrefs(MENU)) if (h !== "/") expect(COLLECTIONS).toHaveProperty(slug(h));
  });

  it("cleans home page sections", () => {
    expect(cleanSection({ type: "category_showcase", data: { heading: "Curtains", ctaHref: "/collections/curtains-and-blinds" } })).toBeNull();
    const tabs = cleanSection({ type: "collection_tabs", data: { tabs: [{ collectionSlug: "sale" }, { collectionSlug: "top-rated" }] } });
    expect(tabs.tabs).toEqual([{ collectionSlug: "sale" }]);
    const hero = { slides: [] };
    expect(cleanSection({ type: "hero", data: hero })).toBe(hero);
  });
});
