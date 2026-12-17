"use client";

import type { ProductDto } from "@dec-walls/types";
import { Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/app/cart-context";
import { ProductCard } from "./product-card";

/** Products saved with the heart on this device, at today's prices. */
export function WishlistGrid() {
  const { ready, savedSlugs } = useCart();
  const [products, setProducts] = useState<ProductDto[] | null>(null);
  const [failed, setFailed] = useState(false);
  const key = savedSlugs.join(",");

  useEffect(() => {
    if (!ready || !key) return;
    let stale = false;
    fetch(`/api/products?slugs=${encodeURIComponent(key)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { items: ProductDto[] }) => { if (!stale) { setProducts(data.items); setFailed(false); } })
      .catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [ready, key]);

  if (ready && !key) {
    return (
      <div className="product-shelf-empty">
        <Heart size={24} strokeWidth={1.5} aria-hidden="true" style={{ margin: "0 auto 12px" }} />
        <p style={{ fontSize: 14, marginBottom: 16 }}>Tap the heart on any piece to keep it here.</p>
        <Link href="/collections/new-in" style={{ color: "#111", fontSize: 14, textDecoration: "underline", textUnderlineOffset: 4 }}>Shop new in</Link>
      </div>
    );
  }
  if (failed) return <p className="product-shelf-empty" role="alert">Your wishlist could not be loaded. Check your connection and reload the page.</p>;
  if (!products) return <p className="product-shelf-empty" aria-live="polite">Loading your wishlist</p>;

  // Filter by the live list, so a piece disappears as soon as its heart is cleared.
  return (
    <div className="product-shelf-grid">
      {products.filter((p) => savedSlugs.includes(p.slug)).map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
