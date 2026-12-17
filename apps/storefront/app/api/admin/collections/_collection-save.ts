import type { Database } from "@dec-walls/db/client";
import { collectionProducts, collections } from "@dec-walls/db/schema";
import { and, eq, inArray, like, or } from "drizzle-orm";
import { slugify, ConflictError, InputError } from "../products/_product-input";
import { newCollectionSlug, planProductLinks, type CollectionInput } from "./_collection-input";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Saved = { id: string; slug: string };

async function writeProducts(tx: Tx, collectionId: string, productIds: string[]) {
  const existing = await tx
    .select({ productId: collectionProducts.productId, sortOrder: collectionProducts.sortOrder })
    .from(collectionProducts)
    .where(eq(collectionProducts.collectionId, collectionId));
  const { add, remove } = planProductLinks(existing.map((e) => e.productId), productIds);
  if (remove.length) {
    await tx
      .delete(collectionProducts)
      .where(and(eq(collectionProducts.collectionId, collectionId), inArray(collectionProducts.productId, remove)));
  }
  if (add.length) {
    const start = Math.max(-1, ...existing.map((e) => e.sortOrder)) + 1;
    await tx.insert(collectionProducts).values(add.map((productId, i) => ({ collectionId, productId, sortOrder: start + i })));
  }
}

/** Turns known database refusals (possibly wrapped by Drizzle) into messages the admin can act on. */
function rethrowKnown(err: unknown): never {
  const e = err as { code?: string; cause?: { code?: string } };
  const code = e?.code ?? e?.cause?.code;
  if (code === "23505") throw new ConflictError("This collection was changed at the same time. Reload the page and try again.");
  if (code === "23503") throw new InputError("One of the products no longer exists. Reload the page and try again.");
  throw err;
}

export async function createCollection(db: Database, input: CollectionInput): Promise<Saved> {
  return db
    .transaction(async (tx) => {
      const base = slugify(input.name);
      const taken = await tx
        .select({ slug: collections.slug })
        .from(collections)
        .where(or(eq(collections.slug, base), like(collections.slug, `${base}-%`)));
      const slug = newCollectionSlug(input.name, taken.map((t) => t.slug));
      const [created] = await tx
        .insert(collections)
        .values({ slug, name: input.name, description: input.description, status: input.status })
        .returning({ id: collections.id, slug: collections.slug });
      await writeProducts(tx, created.id, input.productIds);
      return created;
    })
    .catch(rethrowKnown);
}

/** The web address never changes, so menus and shared links keep working after a rename. */
export async function updateCollection(db: Database, id: string, input: CollectionInput): Promise<Saved | null> {
  return db
    .transaction(async (tx) => {
      const [updated] = await tx
        .update(collections)
        .set({ name: input.name, description: input.description, status: input.status })
        .where(eq(collections.id, id))
        .returning({ id: collections.id, slug: collections.slug });
      if (!updated) return null;
      await writeProducts(tx, id, input.productIds);
      return updated;
    })
    .catch(rethrowKnown);
}
