import { describe, expect, it } from "vitest";
import {
  optionsForSize,
  parseAddonGroups,
  priceAddons,
  resolveFrameChoice,
  type AddonGroup,
} from "../../packages/domain/src/catalog/addons";

const frame: AddonGroup = {
  group: "Frame",
  required: true,
  options: [
    { label: "No frame", prices: {} },
    { label: "Black", prices: { "12x16 in": 800, "24x36 in": 1800 } },
    { label: "Gold", prices: { "24x36 in": 2400 } },
  ],
};

describe("priceAddons", () => {
  it("prices a frame for the chosen size", () =>
    expect(priceAddons([frame], "24x36 in", [{ group: "Frame", label: "Gold" }])).toEqual({
      ok: true,
      addons: [{ group: "Frame", label: "Gold", price: 2400 }],
      total: 2400,
    }));
  it("No frame is free in every size", () =>
    expect(priceAddons([frame], "12x16 in", [{ group: "Frame", label: "No frame" }])).toMatchObject({ ok: true, total: 0 }));
  it("rejects a frame not offered in that size", () =>
    expect(priceAddons([frame], "12x16 in", [{ group: "Frame", label: "Gold" }])).toEqual({ ok: false, reason: "not_offered" }));
  it("rejects an unknown frame", () =>
    expect(priceAddons([frame], "12x16 in", [{ group: "Frame", label: "Pink" }])).toEqual({ ok: false, reason: "unknown" }));
  it("rejects a choice for a group the product does not have", () =>
    expect(priceAddons([], "12x16 in", [{ group: "Frame", label: "Black" }])).toEqual({ ok: false, reason: "unknown" }));
  it("an old line without a frame gets the free No frame", () =>
    expect(priceAddons([frame], "12x16 in", [])).toEqual({ ok: true, addons: [{ group: "Frame", label: "No frame", price: 0 }], total: 0 }));
  it("rejects a missing required group with no free choice", () => {
    const paidOnly = { ...frame, options: frame.options.filter((o) => o.label !== "No frame") };
    expect(priceAddons([paidOnly], "12x16 in", [])).toEqual({ ok: false, reason: "missing_required" });
  });
  it("no groups and no choices is free", () =>
    expect(priceAddons([], "Default", [])).toEqual({ ok: true, addons: [], total: 0 }));
  it("matches size titles case-insensitively", () =>
    expect(priceAddons([frame], "12X16 IN", [{ group: "Frame", label: "Black" }])).toMatchObject({ ok: true, total: 800 }));
});

describe("frame helpers", () => {
  it("optionsForSize hides frames without a price", () =>
    expect(optionsForSize(frame, "12x16 in").map((o) => o.label)).toEqual(["No frame", "Black"]));
  it("resolveFrameChoice keeps an offered choice", () =>
    expect(resolveFrameChoice(frame, "24x36 in", "Gold")).toBe("Gold"));
  it("resolveFrameChoice falls back when the size changes", () =>
    expect(resolveFrameChoice(frame, "12x16 in", "Gold")).toBe("No frame"));
  it("parseAddonGroups drops bad data", () => expect(parseAddonGroups([{ group: 1 }])).toEqual([]));
  it("parseAddonGroups keeps good data", () => expect(parseAddonGroups([frame])).toEqual([frame]));
  it("parseAddonGroups handles null", () => expect(parseAddonGroups(null)).toEqual([]));
});
