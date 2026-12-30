import type { ProductDto } from "@dec-walls/types";

/** Photos copied from another shop. Some carry its name, prices or people. */
export function isBorrowedPhoto(photo: string | null | undefined): boolean {
  return /\/external\/|pyariwalls/.test(photo ?? "");
}

/**
 * Whether the photo is fit to feature. Borrowed photos are not, and neither are a few that show something else:
 * stools saved under bedding names, and page banners (a rug, cushions) saved under candles and books.
 */
export function hasSuitablePhoto(product: Pick<ProductDto, "name" | "primaryImageUrl">): boolean {
  const photo = product.primaryImageUrl;
  if (!photo || isBorrowedPhoto(photo) || /\/home\/banner-/.test(photo)) return false;
  return !(/\/sale-[1-4]\./.test(photo) && !/stool|ottoman|pouf/i.test(product.name));
}

/** Suitable photos first; each group keeps its order. */
export function suitablePhotosFirst<T extends Pick<ProductDto, "name" | "primaryImageUrl">>(products: T[]): T[] {
  return [...products.filter(hasSuitablePhoto), ...products.filter((product) => !hasSuitablePhoto(product))];
}
