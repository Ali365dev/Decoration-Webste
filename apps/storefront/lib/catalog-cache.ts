import { unstable_cache } from "next/cache";
import { loadPaymentNames } from "../app/api/payments/_load-config";
import { getCollectionProducts, listCollections, listProducts } from "@dec-walls/domain/catalog";
import { getFooterLinks, getMainNavigation, getSiteContact } from "@dec-walls/domain/cms";

/**
 * Product lists shared by many pages, kept for a minute so a visit does not wait for the database.
 * A save made through this same site clears them at once with revalidatePath("/", "layout");
 * a product saved through another copy of the site shows here within about a minute.
 * Checkout must not use them: it reads prices and stock straight from the database.
 */
const KEEP = { revalidate: 60, tags: ["catalog"] };

export const cachedCollections = unstable_cache(listCollections, ["collections"], KEEP);

export const cachedCollectionProducts = unstable_cache(getCollectionProducts, ["collection-products"], KEEP);

/** Every published product, for search. */
export const cachedCatalog = unstable_cache(async () => (await listProducts({ page: 1, pageSize: 1000 })).items, ["all-products"], KEEP);

/** Menu, footer links, contact details and payment names, shown around every shop page. */
export const cachedPageFrame = unstable_cache(
  async () => {
    const [nav, footer, contact, payments] = await Promise.all([getMainNavigation(), getFooterLinks(), getSiteContact(), loadPaymentNames()]);
    return { nav, footer, contact, payments };
  },
  ["page-frame"],
  KEEP,
);
