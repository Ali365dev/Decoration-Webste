"use client";

import type { ReviewDto } from "@dec-walls/domain/catalog";
import type { ProductDto } from "@dec-walls/types";
import { Heart, HelpCircle, Layers, Minus, Plus, RefreshCw, Ruler, Share2, Star, Truck } from "lucide-react";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { ProductGallery } from "@/components/product/product-gallery";
import { Reveal } from "@/components/motion/reveal";
import productStyles from "@/components/product/product-detail.module.css";
import { useCart } from "@/app/cart-context";
import { formatRs } from "@/lib/money";
import { optionsForSize, resolveFrameChoice } from "@dec-walls/domain/catalog/addons";
import { ProductOptions, activeVariants, frameGroup, hasSizeChoice } from "@/components/product/product-options";
import { ProductSpecs } from "@/components/product/product-specs";
import { SizeGuide } from "@/components/product/size-guide";

function formatPrice(amount: number, currency: string) {
  return currency === "PKR" ? formatRs(amount) : `${currency} ${amount.toLocaleString("en-PK")}`;
}

export function ProductExperience({
  product,
  collectionSlug = "new-in",
  recommendedProducts = [],
  reviews = [],
}: {
  product: ProductDto;
  collectionSlug?: string;
  recommendedProducts?: ProductDto[];
  reviews?: ReviewDto[];
}) {
  const photos = [product.primaryImageUrl, product.hoverImageUrl].filter(
    (photo): photo is string => Boolean(photo),
  );
  const galleryPhotos = Array.from(new Set([
    ...photos,
    ...(product.galleryImageUrls ?? []),
  ]));
  const variants = useMemo(() => activeVariants(product), [product]);
  const group = frameGroup(product);
  const [variant, setVariant] = useState(() => variants.find((v) => v.title !== "Default") ?? variants[0] ?? null);
  const [frame, setFrame] = useState<string | null>(() =>
    group && variant ? resolveFrameChoice(group, variant.title, null) : null,
  );
  const [photoIndex, setPhotoIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { addItem, openCart } = useCart();
  const [zoomed, setZoomed] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const closeSizeGuide = useCallback(() => setSizeGuideOpen(false), []);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductDto[]>([]);
  const [showDesktopSticky, setShowDesktopSticky] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  const chooseVariant = useCallback((next: NonNullable<typeof variant>) => {
    setVariant(next);
    if (group) setFrame((current) => resolveFrameChoice(group, next.title, current));
  }, [group]);

  const framePrice = group && variant && frame
    ? optionsForSize(group, variant.title).find((f) => f.label === frame)?.price ?? 0
    : 0;
  const basePrice = variant?.price.amount ?? product.price.amount;
  const currentPrice = basePrice + framePrice;
  const baseCompare = variant ? variant.compareAtPrice?.amount ?? (variants.length <= 1 ? product.compareAtPrice?.amount : undefined) : product.compareAtPrice?.amount;
  // Only show a strike-through price when it is really higher than the size's own price.
  const compareAmount = baseCompare && baseCompare > basePrice ? baseCompare + framePrice : null;
  const discountPercent = compareAmount ? Math.round((1 - currentPrice / compareAmount) * 100) : 0;
  const sizeForCart = variant && variant.title !== "Default" ? variant.title : undefined;

  const addTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One add-to-bag handler shared by the main and sticky buttons
  // (the sticky buttons previously only flipped the "Added" label without adding anything).
  const handleAdd = useCallback(() => {
    addItem({
      id: product.slug,
      slug: product.slug,
      name: product.name,
      price: currentPrice,
      currency: product.price.currency,
      quantity,
      size: sizeForCart,
      imageUrl: galleryPhotos[0],
      addons: group && frame ? [{ group: group.group, label: frame }] : undefined,
      addonPrice: framePrice || undefined,
    });
    openCart();
    setAdded(true);
    if (addTimer.current) clearTimeout(addTimer.current);
    addTimer.current = setTimeout(() => setAdded(false), 2000);
  }, [addItem, currentPrice, frame, framePrice, galleryPhotos, group, openCart, product.name, product.price.currency, product.slug, quantity, sizeForCart]);

  useEffect(() => () => { if (addTimer.current) clearTimeout(addTimer.current); }, []);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setZoomed(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  useEffect(() => {
    const storageKey = "dec-walls-recently-viewed";
    let viewedSlugs: string[] = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(parsed)) viewedSlugs = parsed.filter((slug): slug is string => typeof slug === "string");
    } catch {}
    const recent = viewedSlugs
      .filter((slug) => slug !== product.slug)
      .map((slug) => recommendedProducts.find((item) => item.slug === slug))
      .filter((item): item is ProductDto => Boolean(item));
    setRecentlyViewed(recent);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([product.slug, ...viewedSlugs.filter((slug) => slug !== product.slug)].slice(0, 8)));
    } catch {}
  }, [product.slug, recommendedProducts]);

  useEffect(() => {
    const update = () => setShowDesktopSticky(window.scrollY > 620);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <>
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href={`/collections/${collectionSlug}`}>{collectionSlug.replaceAll("-", " ")}</Link><span>/</span><span>{product.name}</span>
      </nav>
      <div className="product-detail-layout">
        <ProductGallery
          productName={product.name}
          photos={galleryPhotos}
          index={photoIndex}
          onIndexChange={setPhotoIndex}
          onZoom={() => setZoomed(true)}
          galleryRef={galleryRef}
        />

        <div className="product-information">
          {discountPercent > 0 ? <span className="product-sale-label">-{discountPercent}%</span> : null}
          <div className="product-title-row">
            <h1>{product.name}</h1>
          </div>
          <p className="product-price">
            <span className={compareAmount ? "price-sale" : undefined}>{formatPrice(currentPrice, product.price.currency)}</span>
            {compareAmount && product.compareAtPrice ? <s className="product-compare-price">{formatPrice(compareAmount, product.compareAtPrice.currency)}</s> : null}
          </p>

          <ProductOptions
            product={product}
            variants={variants}
            variant={variant}
            onVariant={chooseVariant}
            frame={frame}
            onFrame={setFrame}
            onSizeGuide={() => setSizeGuideOpen(true)}
          />

          <div className="product-addons">
            {hasSizeChoice(variants) ? null : (
              <button type="button" onClick={() => setSizeGuideOpen(true)}><Ruler size={16} strokeWidth={1.5} aria-hidden="true" /> Size guide</button>
            )}
            <a href="mailto:hello@decwalls.pk?subject=Product%20question"><HelpCircle size={16} strokeWidth={1.5} aria-hidden="true" /> Ask a Question</a>
            <button
              type="button"
              onClick={() => {
                const url = window.location.href;
                if (navigator.share) navigator.share({ title: product.name, url }).catch(() => {});
                else navigator.clipboard?.writeText(url).catch(() => {});
              }}
            ><Share2 size={16} strokeWidth={1.5} aria-hidden="true" /> Share</button>
          </div>

          <div className="product-purchase-row">
            <div className="quantity-stepper" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={14} /></button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}><Plus size={14} /></button>
            </div>
            <motion.button
              type="button"
              className="product-add-button"
              onClick={handleAdd}
              whileTap={{ scaleX: 0.93, scaleY: 0.96 }}
              transition={{ type: "spring", stiffness: 500, damping: 20 }}
            >{added ? "Added to bag" : "Add to bag"}</motion.button>
            <Link href="/wishlist" className="product-action-button" aria-label="Wishlist"><Heart size={16} strokeWidth={1.5} /></Link>
            <button type="button" className="product-action-button" aria-label="Compare product"><Layers size={16} strokeWidth={1.5} /></button>
          </div>
          <div className="product-meta-row"><span>Sku:</span><span>{variant?.sku ?? product.slug.toUpperCase()}</span></div>
          <div className="product-meta-row"><span>Available:</span><span>In stock</span></div>
          <div className="product-delivery-note">
            <p><Truck size={18} strokeWidth={1.4} /><span><strong>Estimate delivery times:</strong> 3-4 days</span></p>
            <p><RefreshCw size={18} strokeWidth={1.4} /><span><strong>Disclaimer:</strong> Actual colors may vary due to variations on screen</span></p>
          </div>

          <ProductInfoSections product={product} reviews={reviews} />

        </div>
      </div>

      <ProductShelf title="Recently Viewed" products={recentlyViewed.length ? recentlyViewed : recommendedProducts.filter((item) => item.id !== product.id).slice(0, 4)} />
      <ProductShelf title="People Also Bought" products={recommendedProducts.filter((item) => item.id !== product.id).slice(0, 4)} />

      <div className="mobile-sticky-buy" aria-label="Quick add to bag">
        <div className="quantity-stepper" aria-label="Quantity">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={14} /></button>
          <span aria-live="polite">{quantity}</span>
          <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}><Plus size={14} /></button>
        </div>
        <button type="button" onClick={handleAdd}>{added ? "Added to bag" : "Add to bag"}</button>
      </div>

      <motion.div
        className="desktop-sticky-buy"
        initial={false}
        animate={showDesktopSticky ? { y: 0, opacity: 1 } : { y: "110%", opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.2, 0.65, 0.3, 1] }}
        style={{ pointerEvents: showDesktopSticky ? "auto" : "none" }}
        aria-label="Sticky add to bag"
      >
        <div className="desktop-sticky-product">
          {product.primaryImageUrl ? <Image src={product.primaryImageUrl} alt="" width={60} height={60} className="object-cover" /> : null}
          <div><strong>{product.name}</strong><span>{formatPrice(currentPrice, product.price.currency)}</span></div>
        </div>
        <div className="desktop-sticky-actions">
          {hasSizeChoice(variants) ? (
            <select
              aria-label={product.optionLabel || "Size"}
              value={variant?.id ?? ""}
              onChange={(event) => {
                const next = variants.find((v) => v.id === event.target.value);
                if (next) chooseVariant(next);
              }}
            >
              {variants.map((v) => <option key={v.id} value={v.id}>{v.title} · {formatPrice(v.price.amount, v.price.currency)}</option>)}
            </select>
          ) : null}
          <div className="quantity-stepper" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={14} /></button>
            <span>{quantity}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}><Plus size={14} /></button>
          </div>
          <button type="button" className="product-add-button" onClick={handleAdd}>{added ? "Added to bag" : "Add to bag"}</button>
        </div>
      </motion.div>

      <SizeGuide open={sizeGuideOpen} onClose={closeSizeGuide} product={product} variants={variants} variant={variant} />

      {zoomed && galleryPhotos[photoIndex] ? (
        <div className="product-zoom-overlay" role="dialog" aria-modal="true" aria-label="Product image zoom" onClick={() => setZoomed(false)}>
          <button type="button" aria-label="Close zoom" onClick={() => setZoomed(false)}>×</button>
          <Image src={galleryPhotos[photoIndex]} alt={product.name} fill sizes="100vw" className="object-contain" />
        </div>
      ) : null}
    </>
  );
}

type InfoSection = "description" | "reviews" | "shipping" | "returns";

/**
 * Description, reviews, shipping and returns as sections in the details
 * column. Keeping them beside the gallery makes that column the long one, so
 * the photos stay pinned while the customer reads. Each opens and closes with
 * a height animation; Description starts open.
 */
function ProductInfoSections({ product, reviews }: { product: ProductDto; reviews: ReviewDto[] }) {
  const [open, setOpen] = useState<InfoSection[]>(["description"]);
  const sections: [InfoSection, string][] = [
    ["description", "Description"],
    ["reviews", reviews.length ? `Reviews (${reviews.length})` : "Reviews"],
    ["shipping", "Shipping & Returns"],
    ["returns", "Return Policies"],
  ];
  const toggle = (key: InfoSection) =>
    setOpen((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  return (
    <div className={productStyles.sections}>
      {sections.map(([key, label]) => {
        const isOpen = open.includes(key);
        return (
          <section key={key} className={`${productStyles.section} ${isOpen ? productStyles.sectionOpen : ""}`}>
            <h2 className={productStyles.sectionHeading}>
              <button
                type="button"
                id={`product-section-${key}`}
                aria-expanded={isOpen}
                aria-controls={`product-section-${key}-panel`}
                className={productStyles.sectionButton}
                onClick={() => toggle(key)}
              >
                <span className={productStyles.sectionLabel}>{label}</span>
                <span className={productStyles.sectionIcon} aria-hidden="true" />
              </button>
            </h2>
            <div
              id={`product-section-${key}-panel`}
              role="region"
              aria-labelledby={`product-section-${key}`}
              inert={!isOpen}
              className={productStyles.sectionBody}
            >
              <div className={productStyles.sectionInner}>
                <div className={productStyles.sectionContent}>
                  <ProductTabContent tab={key} product={product} reviews={reviews} />
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function ProductShelf({ title, products }: { title: string; products: ProductDto[] }) {
  return (
    <Reveal as="section" className="product-shelf">
      <div className="product-shelf-heading"><h2>{title}</h2><p>Discover more pieces from the collection.</p></div>
      {products.length ? <div className="product-shelf-grid">{products.map((item) => <ProductCard key={item.id} product={item} />)}</div> : <p className="product-shelf-empty">More products will appear here as the collection grows.</p>}
    </Reveal>
  );
}

function StarRating({ rating, max = 5, size = 16 }: { rating: number; max?: number; size?: number }) {
  return (
    <div className="product-review-stars" aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          size={size}
          strokeWidth={1.5}
          fill={i < rating ? "currentColor" : "none"}
          style={{ color: i < rating ? "#b8955a" : undefined }}
        />
      ))}
    </div>
  );
}

function ProductTabContent({ tab, product, reviews = [] }: { tab: "description" | "reviews" | "shipping" | "returns"; product: ProductDto; reviews?: ReviewDto[] }) {
  if (tab === "description") {
    return (
      <>
        <p>{product.description ?? `${product.name} from our carefully selected home collection. Actual colours may vary slightly due to screen settings.`}</p>
        <ProductSpecs product={product} />
      </>
    );
  }
  if (tab === "reviews") {
    if (!reviews.length) {
      return (
        <div className="product-review-empty">
          <StarRating rating={0} />
          <h2>Customer reviews</h2>
          <p>There are no reviews yet for this product.</p>
        </div>
      );
    }
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    return (
      <div className="product-reviews-list">
        <div className="product-reviews-summary">
          <StarRating rating={Math.round(avg)} size={20} />
          <span className="product-reviews-avg">{avg.toFixed(1)} out of 5</span>
          <span className="product-reviews-count">({reviews.length} {reviews.length === 1 ? "review" : "reviews"})</span>
        </div>
        {reviews.map((review) => (
          <div key={review.id} className="product-review-item">
            <div className="product-review-header">
              <StarRating rating={review.rating} />
              <span className="product-review-author">{review.customerName ?? "Verified customer"}</span>
              <time className="product-review-date" dateTime={review.createdAt}>
                {new Date(review.createdAt).toLocaleDateString("en-PK", { year: "numeric", month: "long", day: "numeric" })}
              </time>
            </div>
            {review.title ? <h3 className="product-review-title">{review.title}</h3> : null}
            {review.body ? <p className="product-review-body">{review.body}</p> : null}
          </div>
        ))}
      </div>
    );
  }
  if (tab === "shipping") return <p>Shipping rates depend on the destination and order weight. In-stock items are sent after payment and order checks are complete. Delivery times can vary with processing, customs, and transit. Customs duties and clearance charges are payable by the customer.</p>;
  return <p>Returns are accepted within 10 days for eligible unworn items. Contact customer care before returning an item. Products must be returned safely packed in their original packaging.</p>;
}
