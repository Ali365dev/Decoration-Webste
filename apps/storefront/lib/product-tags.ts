import type { ProductDto } from "@dec-walls/types";

/** Value of products.label that marks a new arrival (also what fills the "new-in" collection). */
export const NEW_LABEL = "NEW IN";

export type ProductTags = { isNew: boolean; percentOff: number | null };

/**
 * The tags on a product photo. The sale tag always comes from the prices, so it cannot disagree with the
 * crossed-out price next to it.
 */
export function productTags(product: Pick<ProductDto, "label" | "price" | "compareAtPrice">): ProductTags {
  const was = product.compareAtPrice?.amount ?? 0;
  const now = product.price.amount;
  return {
    isNew: product.label === NEW_LABEL,
    // A tiny reduction still shows as 1% rather than "-0%".
    percentOff: was > now && now > 0 ? Math.max(1, Math.round((1 - now / was) * 100)) : null,
  };
}
