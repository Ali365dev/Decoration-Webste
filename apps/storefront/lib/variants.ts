import type { ProductDto, ProductVariantDto } from "@dec-walls/types";

/** Active variants in display order. A lone "Default" variant means there is no choice to make. */
export function activeVariants(product: ProductDto): ProductVariantDto[] {
  return (product.variants ?? []).filter((v) => v.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
}
