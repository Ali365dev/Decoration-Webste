import { cache } from "react";
import { getProductBySlug, listCollections } from "@dec-walls/domain/catalog";
import type { CollectionDto, ProductDto } from "@dec-walls/types";

/** A product customers may see. Drafts and archived products read as missing. Asked for twice per page, loaded once. */
export const getVisibleProduct = cache(async (slug: string): Promise<ProductDto | null> => {
  const product = await getProductBySlug(slug);
  return product?.status === "published" ? product : null;
});

export const getCollections = cache(listCollections);

/** The collection a product is listed under when it is opened directly: a real one before "New In" or "Sale". */
export function homeCollection(product: ProductDto, collections: CollectionDto[]): CollectionDto | undefined {
  const own = collections.filter((c) => product.collectionSlugs?.includes(c.slug) || product.categorySlug === c.slug);
  return own.find((c) => c.slug !== "new-in" && c.slug !== "sale") ?? own[0];
}
