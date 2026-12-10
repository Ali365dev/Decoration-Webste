import { describe, expect, it } from "vitest";
import { convert, formatDimensions, parseDimensions } from "../../apps/storefront/lib/dimensions";

describe("parseDimensions", () => {
  it("reads a bedding title with brackets and IN.", () => {
    expect(parseDimensions("SINGLE (60X90 IN.)")).toEqual({ w: 60, h: 90, unit: "in" });
    expect(parseDimensions("DOUBLE (90X95 IN.)")).toEqual({ w: 90, h: 95, unit: "in" });
  });

  it("reads wall art sizes with × and spaces", () => {
    expect(parseDimensions("24 × 36 in")).toEqual({ w: 24, h: 36, unit: "in" });
    expect(parseDimensions("16x20 in")).toEqual({ w: 16, h: 20, unit: "in" });
  });

  it("reads centimetres and feet", () => {
    expect(parseDimensions("60 x 90 cm")).toEqual({ w: 60, h: 90, unit: "cm" });
    expect(parseDimensions("5x6.5 ft")).toEqual({ w: 60, h: 78, unit: "in" });
  });

  it("reads paper sizes in cm", () => {
    expect(parseDimensions("A4")).toEqual({ w: 21, h: 29.7, unit: "cm" });
  });

  it("reads a single diameter", () => {
    expect(parseDimensions("24 in")).toEqual({ w: 24, h: 24, unit: "in" });
  });

  it("returns null for titles without a size", () => {
    expect(parseDimensions("Large")).toBeNull();
    expect(parseDimensions("323")).toBeNull();
    expect(parseDimensions("")).toBeNull();
  });
});

describe("formatDimensions", () => {
  it("converts inches to whole cm", () => {
    expect(formatDimensions({ w: 16, h: 20, unit: "in" }, "cm")).toBe("41 × 51 cm");
  });

  it("converts cm to half inches", () => {
    expect(formatDimensions({ w: 21, h: 29.7, unit: "cm" }, "in")).toBe("8.5 × 11.5 in");
  });

  it("writes a diameter", () => {
    expect(formatDimensions({ w: 24, h: 24, unit: "in" }, "in", { circle: true })).toBe("Ø 24 in");
  });

  it("convert keeps the same unit untouched", () => {
    const d = { w: 1, h: 2, unit: "in" as const };
    expect(convert(d, "in")).toBe(d);
  });
});
