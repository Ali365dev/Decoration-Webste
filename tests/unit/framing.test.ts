import { describe, expect, it } from "vitest";
import { WITH_FRAME, splitFraming } from "../../apps/storefront/lib/framing";

const labels = ["No frame", "Black frame", "Rustic gold frame"];

describe("splitFraming", () => {
  it("offers no colours without a frame", () => {
    const split = splitFraming(labels, "No frame");
    expect(split.framings).toEqual(["No frame", WITH_FRAME]);
    expect(split.framing).toBe("No frame");
    expect(split.colours).toEqual([{ name: "None", label: "No frame" }]);
  });

  it("offers the frame colours with a frame, tied to the saved options", () => {
    const split = splitFraming(labels, "Rustic gold frame");
    expect(split.framing).toBe(WITH_FRAME);
    expect(split.colours.map((c) => c.name)).toEqual(["Black", "Rustic gold"]);
    expect(split.colours[1]!.label).toBe("Rustic gold frame");
    expect(split.labelFor(WITH_FRAME)).toBe("Black frame");
    expect(split.labelFor("No frame")).toBe("No frame");
  });

  it("asks only about colour when every option has a frame", () => {
    expect(splitFraming(["Black", "White"], "White").framings).toEqual([WITH_FRAME]);
  });
});
