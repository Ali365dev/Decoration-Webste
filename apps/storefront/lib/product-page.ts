import { cache } from "react";
import { getProductBySlug } from "@dec-walls/domain/catalog";
import type { CollectionDto, ProductDto } from "@dec-walls/types";
import { cachedCollectionProducts, cachedCollections } from "./catalog-cache";
import { isNewDesign } from "./landing-design";
import { suitablePhotosFirst } from "./product-photo";

/** A product customers may see. Drafts and archived products read as missing. Asked for twice per page, loaded once. */
export const getVisibleProduct = cache(async (slug: string): Promise<ProductDto | null> => {
  const product = await getProductBySlug(slug);
  return product?.status === "published" ? product : null;
});

export const getCollections = cache(cachedCollections);

/** The collection a product is listed under when it is opened directly: a real one before "New In" or "Sale". */
export function homeCollection(product: ProductDto, collections: CollectionDto[]): CollectionDto | undefined {
  const own = collections.filter((c) => product.collectionSlugs?.includes(c.slug) || product.categorySlug === c.slug);
  return own.find((c) => c.slug !== "new-in" && c.slug !== "sale") ?? own[0];
}

/** Most products sent to a product page for its suggestions and "Recently viewed" row. */
const RELATED_LIMIT = 40;

/** What to suggest beside a product: its own most specific collection first, then new arrivals, unsuitable photos last. */
export function relatedProducts(product: ProductDto, ownCollections: ProductDto[][], newIn: ProductDto[]): ProductDto[] {
  // The smallest collection is the closest match: "Furniture" before "Home Decor".
  const closest = [...ownCollections].sort((a, b) => a.length - b.length).flat();
  const seen = new Set([product.id]);
  const unique = [...closest, ...newIn].filter((item) => !seen.has(item.id) && Boolean(seen.add(item.id)));
  return suitablePhotosFirst(unique).slice(0, RELATED_LIMIT);
}

/** Suggestions for a product page. */
export async function loadRelatedProducts(product: ProductDto): Promise<ProductDto[]> {
  const newIn = cachedCollectionProducts("new-in");
  if (!isNewDesign) return newIn;
  const slugs = (product.collectionSlugs ?? []).filter((slug) => slug !== "new-in" && slug !== "sale");
  const [recent, ...own] = await Promise.all([newIn, ...slugs.map((slug) => cachedCollectionProducts(slug))]);
  return relatedProducts(product, own, recent);
}
