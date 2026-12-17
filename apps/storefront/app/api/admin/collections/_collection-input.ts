import { z } from "zod/v4";
import { InputError, nextFreeSlug, slugify } from "../products/_product-input";

export const collectionInputSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(120),
  description: z
    .string()
    .max(2000)
    .nullish()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  // The database allows only these two for collections.
  status: z.enum(["draft", "published"]).default("published"),
  productIds: z
    .array(z.uuid())
    .max(2000)
    .transform((ids) => [...new Set(ids)]),
});

export type CollectionInput = z.output<typeof collectionInputSchema>;

/** These pages fill themselves (New tag, sale price), so a collection must not take their address. */
const RESERVED_SLUGS = ["sale", "new-in"];

/** The web address for a new collection: from its name, numbered when that address is in use. */
export function newCollectionSlug(name: string, taken: string[]): string {
  const base = slugify(name);
  if (!base) throw new InputError("The name needs some English letters or numbers, for the web address");
  return nextFreeSlug(base, [...taken, ...RESERVED_SLUGS]);
}

/** What to add and remove so that the collection holds exactly `next`. Kept products are left alone, order included. */
export function planProductLinks(existing: string[], next: string[]): { add: string[]; remove: string[] } {
  const had = new Set(existing);
  const wanted = new Set(next);
  return { add: next.filter((id) => !had.has(id)), remove: existing.filter((id) => !wanted.has(id)) };
}
