// Reads a size out of a variant title or spec value, like "16x20 in", "SINGLE (60X90 IN.)",
// "24 × 36 in", "60 x 90 cm", "A3" or a clock's "24 in". Used by the size pickers and the size guide.

export type Unit = "in" | "cm";
export type Dimensions = { w: number; h: number; unit: Unit };

const CM_PER_IN = 2.54;

// ISO paper sizes in cm, portrait.
const PAPER: Record<string, [number, number]> = {
  A0: [84.1, 118.9],
  A1: [59.4, 84.1],
  A2: [42, 59.4],
  A3: [29.7, 42],
  A4: [21, 29.7],
  A5: [14.8, 21],
};

/** Width and height in the unit the text gives (inches when it names none), or null when it holds no size. */
export function parseDimensions(text: string | null | undefined): Dimensions | null {
  if (!text) return null;
  const s = text.toLowerCase().replace(/[″”"]/g, " in ").replace(/[′']/g, " ft ");
  const pair = s.match(/(\d+(?:\.\d+)?)\s*(?:in|inch|inches|cm|ft)?\.?\s*[x×*]\s*(\d+(?:\.\d+)?)\s*(in|inch|inches|cm|ft)?/);
  const unitOf = (u: string | undefined, rest: string): Unit | "ft" => {
    const found = u ?? rest.match(/\b(cm|in|inch|inches|ft)\b/)?.[1];
    if (found === "cm") return "cm";
    if (found === "ft") return "ft";
    return "in";
  };
  if (pair) {
    let w = Number(pair[1]);
    let h = Number(pair[2]);
    const unit = unitOf(pair[3], s);
    if (unit === "ft") { w *= 12; h *= 12; }
    return w > 0 && h > 0 ? { w, h, unit: unit === "ft" ? "in" : unit } : null;
  }
  const paper = text.toUpperCase().match(/\bA([0-5])\b/);
  if (paper) {
    const [w, h] = PAPER[`A${paper[1]}`];
    return { w, h, unit: "cm" };
  }
  // A single measure, like a clock's diameter: "24 in" or "60 cm".
  const single = s.match(/(\d+(?:\.\d+)?)\s*(in|inch|inches|cm)\b/);
  if (single) {
    const d = Number(single[1]);
    return d > 0 ? { w: d, h: d, unit: single[2] === "cm" ? "cm" : "in" } : null;
  }
  return null;
}

export function convert(d: Dimensions, unit: Unit): Dimensions {
  if (d.unit === unit) return d;
  const f = unit === "cm" ? CM_PER_IN : 1 / CM_PER_IN;
  return { w: d.w * f, h: d.h * f, unit };
}

function round(n: number, unit: Unit) {
  // Whole cm; inches to the nearest half.
  return unit === "cm" ? Math.round(n) : Math.round(n * 2) / 2;
}

/** "16 × 20 in" or "41 × 51 cm"; a square single measure reads "Ø 24 in" when `round` is set. */
export function formatDimensions(d: Dimensions, unit: Unit, opts: { circle?: boolean } = {}): string {
  const c = convert(d, unit);
  if (opts.circle) return `Ø ${round(c.w, unit)} ${unit}`;
  return `${round(c.w, unit)} × ${round(c.h, unit)} ${unit}`;
}
