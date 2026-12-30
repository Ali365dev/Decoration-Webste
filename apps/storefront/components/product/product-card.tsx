"use client";

import type { ProductDto } from "@dec-walls/types";
import { Eye, Heart, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CmsImage } from "@/components/cms/cms-image";
import { useCart } from "@/app/cart-context";
import { activeVariants } from "@/lib/variants";
import { formatRs } from "@/lib/money";
import { isNewDesign } from "@/lib/landing-design";
import { productTags } from "@/lib/product-tags";
import { readableName } from "@/lib/readable-name";
import styles from "@/components/product/product-card.module.css";

export function ProductCard({
  product,
  href = `/products/${product.slug}`,
  listView = false,
  centered = false,
  compact = false,
}: {
  product: ProductDto;
  href?: string;
  listView?: boolean;
  centered?: boolean;
  compact?: boolean;
}) {
  const { addItem, openCart, savedSlugs, toggleSaved } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const tags = productTags(product);
  const isFavorite = savedSlugs.includes(product.slug);
  const [isAdded, setIsAdded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [heartAnim, setHeartAnim] = useState(false);
  const [bagAnim, setBagAnim] = useState(false);

  // Lists do not carry sizes or frames, so look the product up first. One with a choice to make opens its page.
  const addToBag = async () => {
    if (isAdding) return;
    setIsAdding(true);
    try {
      const res = await fetch(`/api/products?slugs=${encodeURIComponent(product.slug)}`);
      const full = res.ok ? ((await res.json()) as { items: ProductDto[] }).items[0] : undefined;
      const variants = full ? activeVariants(full) : [];
      if (!full || variants.length > 1 || full.addons?.length) {
        router.push(href);
        return;
      }
      const variant = variants[0];
      addItem({
        id: full.slug,
        slug: full.slug,
        name: full.name,
        price: variant?.price.amount ?? full.price.amount,
        currency: full.price.currency,
        size: variant && variant.title !== "Default" ? variant.title : undefined,
        imageUrl: full.primaryImageUrl ?? undefined,
      });
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 2000);
      setBagAnim(true);
      // The bag page already shows the bag and has no drawer.
      if (pathname !== "/cart") openCart();
    } catch {
      router.push(href);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <article className={`product-card ${styles.card} ${listView ? `list-view ${styles.listView}` : ""} ${centered ? styles.centered : ""} ${compact ? styles.compact : ""}`}>
      <div className={`product-card-media ${styles.media}`}>
        <Link href={href} className={styles.imageLink} aria-label={`View ${product.name}`}>
          <div className={`product-card-image ${styles.image}`}>
            {product.primaryImageUrl ? (
              <CmsImage
                src={product.primaryImageUrl}
                alt={product.name}
                fill
                sizes="(min-width:1260px) 282px, (min-width:750px) 33vw, 50vw"
                className={`${styles.photo} ${styles.primaryPhoto}`}
              />
            ) : null}
            {product.hoverImageUrl ? (
              <CmsImage
                src={product.hoverImageUrl}
                alt=""
                fill
                sizes="(min-width:1260px) 282px, (min-width:750px) 33vw, 50vw"
                className={`${styles.photo} ${styles.hoverPhoto}`}
              />
            ) : null}
          </div>
        </Link>

        {tags.isNew || tags.percentOff ? (
          <div className={`product-card-badges ${styles.badges}`}>
            {tags.percentOff ? (
              <span className={`product-card-badge is-sale ${styles.badge} ${styles.saleBadge}`}>
                <span className="sr-only">On sale, </span>-{tags.percentOff}%
              </span>
            ) : null}
            {tags.isNew ? <span className={`product-card-badge ${styles.badge}`}>New</span> : null}
          </div>
        ) : null}

        <div className={styles.actions} aria-label={`${product.name} actions`}>
          <button
            className={`${styles.actionButton} ${styles.addAction}`}
            type="button"
            aria-label={isAdded ? "Added to bag" : "Add to bag"}
            data-tooltip={isAdded ? "Added to bag" : "Add to bag"}
            aria-busy={isAdding}
            onClick={() => void addToBag()}
            onAnimationEnd={() => setBagAnim(false)}
          >
            <span className={bagAnim ? "btn-squash" : ""} style={{ display: "flex" }}>
              <ShoppingCart size={17} strokeWidth={1.6} />
            </span>
          </button>
          <button
            className={`${styles.actionButton} ${styles.saveAction} ${isFavorite ? styles.selectedAction : ""}`}
            type="button"
            aria-label={isFavorite ? "Remove from wishlist" : "Add to wishlist"}
            data-tooltip={isFavorite ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isFavorite}
            onClick={() => {
              toggleSaved(product.slug);
              setHeartAnim(false);
              requestAnimationFrame(() => setHeartAnim(true));
            }}
            onAnimationEnd={() => setHeartAnim(false)}
          >
            <span className={heartAnim ? "heart-pop" : ""} style={{ display: "flex" }}>
              <Heart size={18} strokeWidth={1.6} fill={isFavorite ? "currentColor" : "none"} />
            </span>
          </button>
          <Link className={`${styles.actionButton} ${styles.viewAction}`} href={href} aria-label={`View ${product.name}`} data-tooltip="View">
            <Eye size={18} strokeWidth={1.6} />
          </Link>
        </div>
      </div>

      <Link href={href} className={styles.details}>
        <h3 className={styles.name}>{isNewDesign ? readableName(product.name) : product.name}</h3>
        <div className={styles.priceRow}>
          <span>{formatRs(product.price.amount, product.price.currency)}</span>
          {product.compareAtPrice ? (
            <span className={styles.comparePrice}>
              {formatRs(product.compareAtPrice.amount, product.compareAtPrice.currency)}
            </span>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
