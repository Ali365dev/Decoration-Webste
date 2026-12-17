import type { Metadata } from "next";
import { WishlistGrid } from "@/components/product/wishlist-grid";

export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <section className="container-page py-16">
      <h1
        className="mb-4 text-ink"
        style={{
          fontSize: "var(--page-title-size)",
          fontWeight: "var(--heading-font-weight)",
        }}
      >
        Wishlist
      </h1>
      <p className="mb-8 text-body">Pieces you save are kept on this device.</p>
      <WishlistGrid />
    </section>
  );
}
