import type { NavItemDto } from "@dec-walls/types";
import { isBorrowedPhoto } from "./product-photo";

const CSV = "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-";

/** A banner photo that shows what the collection sells. Collections not listed get a plain banner. */
const BANNERS: Record<string, { image: string; position?: string }> = {
  "canvas-and-wall-art": { image: "/home/promo-living-room.webp", position: "center 22%" },
  "islamic-wall-art": { image: `${CSV}20.jpg`, position: "center 42%" },
  "home-decor": { image: `${CSV}02.jpg`, position: "center 45%" },
  "home-decor-furniture": { image: `${CSV}05.jpg`, position: "center 55%" },
  bedding: { image: "/home/hero-bedding.jpg", position: "center 45%" },
  "new-in": { image: "/home/hero-3.jpg", position: "center 35%" },
};

export function collectionBanner(slug: string) {
  return BANNERS[slug] ?? null;
}

/** Our own photos for menu entries whose automatic photo came from another shop. */
const MENU_PHOTOS: Record<string, [string, string]> = {
  "canvas-and-wall-art": [`${CSV}20.jpg`, `${CSV}25.jpg`],
  "islamic-wall-art": [`${CSV}22.jpg`, `${CSV}27.jpg`],
};

/** The menu without borrowed photos. Entries left without one keep showing the previous entry's photos. */
export function cleanMenu(items: NavItemDto[]): NavItemDto[] {
  return items.map((item) => {
    const children = cleanMenu(item.children);
    if (!isBorrowedPhoto(item.imageUrl) && !isBorrowedPhoto(item.imageUrl2)) return { ...item, children };
    const own = MENU_PHOTOS[item.href.split("/").pop() ?? ""];
    return {
      ...item,
      children,
      imageUrl: own?.[0] ?? null,
      imageHref: item.href,
      imageUrl2: own?.[1] ?? null,
      imageHref2: item.href,
    };
  });
}

/** A price from the address, like ?max=2499, or null when it is missing or not a price. */
export function priceParam(value: string | string[] | undefined): number | null {
  const number = Number(Array.isArray(value) ? value[0] : value);
  return value && Number.isFinite(number) && number >= 0 ? number : null;
}
