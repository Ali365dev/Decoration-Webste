/** The most of one line checkout accepts. */
export const MAX_QUANTITY = 100;

type Line = { id: string; quantity: number };

/** Adds a line, merging with the same one. `replace` sets the quantity instead, for Buy now. */
export function addLine<T extends Line>(items: T[], line: T, { replace = false } = {}): T[] {
  const existing = items.find((i) => i.id === line.id);
  const quantity = Math.min(MAX_QUANTITY, line.quantity + (existing && !replace ? existing.quantity : 0));
  return existing
    ? items.map((i) => (i.id === line.id ? { ...i, ...line, quantity } : i))
    : [...items, { ...line, quantity }];
}

/** Puts a removed line back at its old position, or merges it if it was added again meanwhile. */
export function restoreLine<T extends Line>(items: T[], line: T, index: number): T[] {
  if (items.some((i) => i.id === line.id)) return addLine(items, line);
  return [...items.slice(0, index), line, ...items.slice(index)];
}

/** Saves a product, newest first, or removes it when already saved. */
export function toggleSlug(slugs: string[], slug: string): string[] {
  return slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [slug, ...slugs];
}

/** Saved product slugs from storage; anything unreadable counts as empty. */
export function parseSlugs(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((s): s is string => typeof s === "string" && s !== ""))];
  } catch {
    return [];
  }
}
