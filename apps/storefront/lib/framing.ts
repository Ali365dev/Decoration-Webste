/** Labels that mean the piece comes without a frame, like "No frame". */
const UNFRAMED = /no frame|without|none|unframed/i;

export const WITH_FRAME = "With frame";

export type Framing = {
  /** First choice: with or without a frame. */
  framings: string[];
  framing: string;
  /** Second choice: the frame's colour, or "None" without a frame. `label` is the saved option it stands for. */
  colours: { name: string; label: string }[];
  /** The saved option to select when the first choice changes. */
  labelFor: (framing: string) => string | undefined;
};

/** Splits one saved list ("No frame", "Black frame", "Gold frame") into the two questions a shopper answers. */
export function splitFraming(labels: string[], chosen: string | null): Framing {
  const plain = labels.find((label) => UNFRAMED.test(label));
  const framed = labels.filter((label) => !UNFRAMED.test(label));
  const isPlain = chosen !== null && chosen === plain;
  return {
    framings: [...(plain ? [plain] : []), ...(framed.length ? [WITH_FRAME] : [])],
    framing: isPlain ? plain : WITH_FRAME,
    colours: isPlain
      ? [{ name: "None", label: plain }]
      : framed.map((label) => ({ name: label.replace(/\s*frame$/i, "") || label, label })),
    labelFor: (framing) => (framing === plain ? plain : framed[0]),
  };
}
