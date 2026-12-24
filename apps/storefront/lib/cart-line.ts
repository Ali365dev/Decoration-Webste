import type { AddonChoice } from "@dec-walls/domain/catalog/addons";
import { sizeLabel } from "./size-title";

/** One cart line per product, size and add-on choice, so the same print in two frames is two lines. */
export function lineKey(slug: string, size: string | undefined, addons: AddonChoice[] | undefined): string {
  const parts = [slug];
  if (size) parts.push(size);
  for (const a of addons ?? []) parts.push(`${a.group}:${a.label}`);
  return parts.join("|");
}

/** "Black frame", "No frame". Empty when the line has no add-ons. */
export function describeAddons(addons?: AddonChoice[]): string {
  return (addons ?? [])
    .map((a) => {
      const label = a.label.trim();
      const group = a.group.trim().toLowerCase();
      return label.toLowerCase().includes(group) ? label : `${label} ${group}`;
    })
    .join(" · ");
}

/** "16 × 20 in · Black frame" or "Single (60 × 90 in)" for a line's meta text. */
export function describeLine(size: string | undefined, addons?: AddonChoice[]): string {
  return [size ? sizeLabel(size) : "", describeAddons(addons)].filter(Boolean).join(" · ");
}

/**
 * A saved bag as the current code keys it: every line's id is its lineKey, and lines that now share a
 * key (an old "slug-size" line and a new "slug|size" line) are merged. Lines without a slug are dropped.
 */
export function normalizeCart<T extends { id: string; slug: string; size?: string; addons?: AddonChoice[]; quantity: number }>(
  items: unknown[],
): T[] {
  const out: T[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as T;
    if (typeof item.slug !== "string" || !item.slug) continue;
    const id = lineKey(item.slug, item.size, item.addons);
    const existing = out.find((i) => i.id === id);
    if (existing) existing.quantity += item.quantity;
    else out.push({ ...item, id });
  }
  return out;
}
