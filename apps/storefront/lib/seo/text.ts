import type { CollectionDto, ProductDto } from "@dec-walls/types";
import { DELIVERY_TIME, RETURN_WINDOW_DAYS } from "../store-facts";

export const SITE_NAME = "Dec Walls";

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;
const DESCRIPTION_MIN = 70;

/** Adds the shop name once, and leaves it off when it would push the page's own title out of the result. */
export function fullTitle(title: string): string {
  if (title.includes(SITE_NAME)) return title;
  const withSite = `${title} | ${SITE_NAME}`;
  return withSite.length <= TITLE_MAX ? withSite : title;
}

/** One line, cut at a word so search results don't cut it mid-sentence. */
export function clampDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= DESCRIPTION_MAX) return clean;
  const cut = clean.slice(0, DESCRIPTION_MAX - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.–—-]+$/, "")}…`;
}

function describe(own: string | null | undefined, fallback: string): string {
  const text = own?.replace(/\s+/g, " ").trim() ?? "";
  if (text.length >= DESCRIPTION_MIN) return clampDescription(text);
  const lead = text.length > 10 ? (/[.!?]$/.test(text) ? text : `${text}.`) : fallback;
  return clampDescription(`${lead} Delivery across Pakistan in ${DELIVERY_TIME}, with ${RETURN_WINDOW_DAYS}-day returns.`);
}

/** The product's own description, or one written from its details when it is missing or very short. */
export function productDescription(product: Pick<ProductDto, "name" | "description" | "material" | "color">): string {
  const details = [product.material, product.color].filter(Boolean).join(", ");
  return describe(product.description, `Buy ${product.name}${details ? ` (${details})` : ""} online at ${SITE_NAME}.`);
}

export function collectionDescription(collection: Pick<CollectionDto, "name" | "description">): string {
  return describe(collection.description, `Shop ${collection.name} online at ${SITE_NAME}.`);
}
