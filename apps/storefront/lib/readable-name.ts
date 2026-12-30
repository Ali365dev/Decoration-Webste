/** Names typed in capitals, in normal case: "BED IN A BAG" becomes "Bed in a Bag". Other names are left alone. */
export function readableName(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/(^|[\s(\-–])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase())
    .replace(/ (A|An|And|For|In|Of|On|The|With)(?= )/g, (word) => word.toLowerCase());
}
