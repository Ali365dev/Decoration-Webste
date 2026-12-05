import type { Database } from "@dec-walls/db/client";
import { settings } from "@dec-walls/db/schema";
import { eq } from "drizzle-orm";
import {
  ATTRIBUTE_LIBRARY_KEY,
  mergeIntoLibrary,
  parseAttributeLibrary,
  type AttributeLibrary,
} from "@dec-walls/domain/catalog/attribute-library";
import { getProductType } from "@dec-walls/domain/catalog/product-types";

type Executor = Pick<Database, "select" | "insert">;

/** The saved library, completed from the starter lists. */
export async function loadLibrary(db: Executor): Promise<AttributeLibrary> {
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, ATTRIBUTE_LIBRARY_KEY));
  return parseAttributeLibrary(row?.value);
}

export async function saveLibrary(db: Executor, library: AttributeLibrary): Promise<void> {
  const value = library as unknown as Record<string, unknown>;
  await db
    .insert(settings)
    .values({ key: ATTRIBUTE_LIBRARY_KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

/**
 * Adds the sizes, frame names and spec values used on a product to its type's lists, so a value
 * typed on the product form shows up next time. Writes only when something new was used.
 */
export async function rememberProductValues(
  db: Executor,
  input: {
    productType?: string | null;
    variants: { title: string }[];
    specs?: Record<string, string>;
    addons?: { options: { label: string }[] }[];
  },
): Promise<void> {
  if (input.productType === undefined && input.specs === undefined && input.addons === undefined) return;
  const type = getProductType(input.productType);
  const library = await loadLibrary(db);
  const { library: next, changed } = mergeIntoLibrary(library, type.key, {
    sizes: input.variants.map((v) => v.title),
    frames: (input.addons ?? []).flatMap((g) => g.options.map((o) => o.label)),
    specs: input.specs ?? {},
  });
  if (changed) await saveLibrary(db, next);
}
