import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo/metadata";
import { listProducts } from "@dec-walls/domain/catalog";
import { getFooterLinks, getSiteContact } from "@dec-walls/domain/cms";
import { loadPaymentNames } from "@/app/api/payments/_load-config";
import { StoreFooter } from "@/components/layout/store-footer";
import { CartClient } from "./cart-client";

export const metadata: Metadata = { title: "Your bag", robots: NO_INDEX };

export default async function CartPage() {
  const [{ items: products }, footer, contact, payments] = await Promise.all([
    // Suggestions are optional: the bag must open even when they cannot be loaded.
    listProducts({ page: 1, pageSize: 4 }).catch(() => ({ items: [] })),
    getFooterLinks(),
    getSiteContact(),
    loadPaymentNames(),
  ]);

  return (
    <>
      <CartClient recommendations={products} />
      <StoreFooter links={footer} contact={contact} payments={payments} />
    </>
  );
}
