import { describe, expect, it } from "vitest";
import { defaultHomePage } from "@dec-walls/domain/cms/defaults";
import { buildHomePage } from "@dec-walls/domain/cms/load";
import { LANDING_SECTION_TYPES, parseSection } from "@dec-walls/validation/cms";
import { parseHomeUpdate } from "../../apps/storefront/app/api/admin/storefront/_input";
import { forEditing, homeVersion, type AdminSection } from "../../apps/storefront/app/api/admin/storefront/_store";
import { newLandingBlocks } from "../../apps/storefront/lib/landing-content";

const page = { id: "p", slug: "home", title: "Dec Walls", seoTitle: null, seoDescription: null };
const stored: AdminSection[] = defaultHomePage.blocks.map(({ id, type, sortOrder, data }) => ({ id, type, sortOrder, hidden: false, data }));
const rows = (sections: AdminSection[]) => sections.map((s) => ({ ...s, data: s.hidden ? { ...s.data, hidden: true } : s.data }));
const shown = (sections: AdminSection[]) => newLandingBlocks(buildHomePage(page, rows(sections))).map(({ type, data }) => ({ type, data }));
const editing = forEditing(stored);

const save = (sections: AdminSection[]) => {
  const update = parseHomeUpdate(
    { version: "v", sections: sections.map(({ id, hidden, data }) => ({ id, hidden, data })) },
    editing,
    "v",
  );
  // As the database keeps them: added sections get their own id, and order is by position.
  return { update, saved: update.sections.map((s, i) => ({ id: s.isNew ? `db-${i}` : s.id, type: s.type, sortOrder: (i + 1) * 10, hidden: s.hidden, data: s.data })) };
};

describe("editing the new design's home page", () => {
  it("lists every section the shop shows, in the same order and with the same content", () => {
    expect(editing.filter((s) => !s.hidden).map(({ type, data }) => ({ type, data }))).toEqual(shown(stored));
    for (const type of LANDING_SECTION_TYPES) expect(editing.filter((s) => s.type === type)).toHaveLength(1);
  });

  it("has valid content in every section", () => {
    for (const s of editing) expect(parseSection(s.type, s.data), s.type).toMatchObject({ ok: true });
  });

  it("changes nothing on the shop when it is saved as it is", () => {
    const { update, saved } = save(editing);
    expect(update.sections.filter((s) => s.isNew).map((s) => s.type)).toEqual(expect.arrayContaining([...LANDING_SECTION_TYPES, "collection_tabs"]));
    expect(update.sections.filter((s) => s.isNew)).toHaveLength(6);
    expect(shown(saved)).toEqual(shown(stored));
    // Once saved, the dashboard reads back exactly what is stored.
    expect(forEditing(saved)).toEqual(saved);
  });

  it("shows edits, a new order and hidden sections as saved", () => {
    const edited = editing.map((s) => (s.type === "made_by_us" ? { ...s, data: { ...s.data, heading: "Our workshop" } } : s));
    edited.push(edited.splice(edited.findIndex((s) => s.type === "trust_badges"), 1)[0]!);
    const care = edited.find((s) => s.type === "customer_care")!;
    const { saved } = save(edited.map((s) => (s === care ? { ...s, hidden: true } : s)));
    const result = shown(saved);
    expect(result.find((s) => s.type === "made_by_us")!.data.heading).toBe("Our workshop");
    expect(result.at(-1)!.type).toBe("trust_badges");
    expect(result.some((s) => s.type === "customer_care")).toBe(false);
  });

  it("does not bring sections back when all of them are hidden", () => {
    const { saved } = save(editing.map((s) => ({ ...s, hidden: s.hidden || (LANDING_SECTION_TYPES as readonly string[]).includes(s.type) })));
    expect(shown(saved).some((s) => (LANDING_SECTION_TYPES as readonly string[]).includes(s.type))).toBe(false);
  });

  it("keeps a link chosen in the dashboard, even one the old corrections replaced", () => {
    const hero = editing.find((s) => s.type === "hero")!;
    const slides = (hero.data.slides as Record<string, unknown>[]).map((slide) => ({ ...slide, ctaHref: "/collections/new-in" }));
    const { saved } = save(editing.map((s) => (s === hero ? { ...s, data: { slides } } : s)));
    expect((shown(saved)[0]!.data.slides as { ctaHref: string }[]).every((s) => s.ctaHref === "/collections/new-in")).toBe(true);
  });

  it("refuses to drop one of the design's sections and gives a steady version", () => {
    expect(() => save(editing.filter((s) => s.type !== "shop_by_room"))).toThrow(/cannot be removed/);
    const version = () => homeVersion({ seoTitle: null, seoDescription: null, sections: forEditing(stored) });
    expect(version()).toBe(version());
  });
});
