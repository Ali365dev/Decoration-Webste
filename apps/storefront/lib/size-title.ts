/**
 * "SINGLE (60X90 IN.)" reads as name "Single" and detail "60 × 90 in", so a size can show the
 * name large and the measurement small. Titles that are only a size ("16x20 in") keep it as the name.
 */
export function splitSizeTitle(title: string): { name: string; detail: string | null } {
  const bracket = title.match(/^(.*?)\s*\((.+)\)\s*$/);
  if (bracket && bracket[1].trim()) {
    const name = bracket[1].trim();
    return { name: name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name, detail: tidy(bracket[2]) };
  }
  return { name: tidy(title), detail: null };
}

/** "Single (60 × 90 in)": a size title as one readable line, for the bag, checkout and orders. */
export function sizeLabel(title: string): string {
  const { name, detail } = splitSizeTitle(title);
  return detail ? `${name} (${detail})` : name;
}

function tidy(text: string) {
  return text.replace(/\s*[x×X]\s*/g, " × ").replace(/\bIN\.?$/i, "in").replace(/\bCM\b/i, "cm").trim();
}
