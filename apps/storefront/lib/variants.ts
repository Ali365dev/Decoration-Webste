import type { AddonGroupDto, ProductDto, ProductVariantDto } from "@dec-walls/types";
import { optionsForSize, resolveFrameChoice } from "@dec-walls/domain/catalog/addons";

/** Active variants in display order. A lone "Default" variant means there is no choice to make. */
export function activeVariants(product: ProductDto): ProductVariantDto[] {
  return (product.variants ?? []).filter((v) => v.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function frameGroup(product: ProductDto): AddonGroupDto | null {
  return (product.addons ?? []).find((g) => g.group.toLowerCase() === "frame") ?? product.addons?.[0] ?? null;
}

/** The price the product page opens with: the first size, plus its frame when one is chosen for the customer. */
export function openingPrice(product: ProductDto): number {
  const variants = activeVariants(product);
  const variant = variants.find((v) => v.title !== "Default") ?? variants[0];
  if (!variant) return product.price.amount;
  const group = frameGroup(product);
  const frame = group ? resolveFrameChoice(group, variant.title, null) : null;
  const framePrice = group && frame ? optionsForSize(group, variant.title).find((f) => f.label === frame)?.price ?? 0 : 0;
  return variant.price.amount + framePrice;
}
