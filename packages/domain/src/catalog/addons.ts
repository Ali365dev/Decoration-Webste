// Priced add-ons chosen on top of a variant, for now one "Frame" group on wall art.
// A frame's price depends on the size: `prices` maps a variant title to a price.
// A missing price means "not offered in that size"; empty `prices` means free in every size.
import { z } from "zod";

export type AddonOption = { label: string; prices: Record<string, number> };
export type AddonGroup = { group: string; required: boolean; options: AddonOption[] };
export type AddonChoice = { group: string; label: string };
export type PricedAddon = { group: string; label: string; price: number };

export type PriceAddonsResult =
  | { ok: true; addons: PricedAddon[]; total: number }
  | { ok: false; reason: "unknown" | "not_offered" | "missing_required" };

const optionSchema = z.object({
  label: z.string().trim().min(1),
  prices: z.record(z.string(), z.number().nonnegative()).default({}),
});
const groupSchema = z.object({
  group: z.string().trim().min(1),
  required: z.boolean().default(false),
  options: z.array(optionSchema).min(1),
});
export const addonGroupsSchema = z.array(groupSchema);

export function parseAddonGroups(value: unknown): AddonGroup[] {
  const parsed = addonGroupsSchema.safeParse(value ?? []);
  return parsed.success ? parsed.data : [];
}

const norm = (s: string) => s.trim().toLowerCase();

/** Price of an option for a size, or null when it is not offered in that size. */
export function priceForSize(option: AddonOption, variantTitle: string): number | null {
  const entries = Object.entries(option.prices ?? {});
  if (entries.length === 0) return 0;
  const hit = entries.find(([title]) => norm(title) === norm(variantTitle));
  return hit ? hit[1] : null;
}

export function optionsForSize(group: AddonGroup, variantTitle: string): { label: string; price: number }[] {
  const out: { label: string; price: number }[] = [];
  for (const option of group.options) {
    const price = priceForSize(option, variantTitle);
    if (price !== null) out.push({ label: option.label, price });
  }
  return out;
}

export function resolveFrameChoice(group: AddonGroup, variantTitle: string, current: string | null): string | null {
  const offered = optionsForSize(group, variantTitle);
  if (current && offered.some((o) => o.label === current)) return current;
  return offered[0]?.label ?? null;
}

export function priceAddons(groups: AddonGroup[], variantTitle: string, choices: AddonChoice[]): PriceAddonsResult {
  const addons: PricedAddon[] = [];
  const chosen = new Set<string>();
  for (const choice of choices) {
    const group = groups.find((g) => norm(g.group) === norm(choice.group));
    if (!group || chosen.has(norm(group.group))) return { ok: false, reason: "unknown" };
    const option = group.options.find((o) => norm(o.label) === norm(choice.label));
    if (!option) return { ok: false, reason: "unknown" };
    const price = priceForSize(option, variantTitle);
    if (price === null) return { ok: false, reason: "not_offered" };
    chosen.add(norm(group.group));
    addons.push({ group: group.group, label: option.label, price });
  }
  for (const group of groups) {
    if (!group.required || chosen.has(norm(group.group))) continue;
    // A line with no choice (a cart saved before frames were added) gets the group's free option,
    // like "No frame", when there is one in that size. This never raises the price.
    const free = optionsForSize(group, variantTitle).find((o) => o.price === 0);
    if (!free) return { ok: false, reason: "missing_required" };
    addons.push({ group: group.group, label: free.label, price: 0 });
  }
  return { ok: true, addons, total: addons.reduce((sum, a) => sum + a.price, 0) };
}
