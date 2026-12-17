"use client";

import type { ReviewDto } from "@dec-walls/domain/catalog";
import type { ProductDto } from "@dec-walls/types";
import { Banknote, Check, Heart, HelpCircle, MessageCircle, Minus, PackageCheck, Plus, RotateCcw, Ruler, Share2, Star, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ProductCard } from "@/components/product/product-card";
import { ProductGallery } from "@/components/product/product-gallery";
import { Reveal } from "@/components/motion/reveal";
import productStyles from "@/components/product/product-detail.module.css";
import { useCart } from "@/app/cart-context";
import { MAX_QUANTITY } from "@/lib/bag";
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, formatRs } from "@/lib/money";
import { productTags } from "@/lib/product-tags";
import { DELIVERY_TIME, RETURN_WINDOW_DAYS, WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";
import { activeVariants, frameGroup } from "@/lib/variants";
import { optionsForSize, resolveFrameChoice } from "@dec-walls/domain/catalog/addons";
import { ProductOptions, hasSizeChoice } from "@/components/product/product-options";
import { ProductSpecs } from "@/components/product/product-specs";
import { SizeGuide } from "@/components/product/size-guide";

function formatPrice(amount: number, currency: string) {
  return currency === "PKR" ? formatRs(amount) : `${currency} ${amount.toLocaleString("en-PK")}`;
}

export function ProductExperience({
  product,
  collectionSlug = "new-in",
  collectionName = "New In",
  recommendedProducts = [],
  reviews = [],
}: {
  product: ProductDto;
  collectionSlug?: string;
  collectionName?: string;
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
  const { addItem, openCart, savedSlugs, toggleSaved } = useCart();
  const router = useRouter();
  const saved = savedSlugs.includes(product.slug);
  const [linkCopied, setLinkCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const closeSizeGuide = useCallback(() => setSizeGuideOpen(false), []);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductDto[]>([]);
  const [buyButtonInView, setBuyButtonInView] = useState(true);
  const buyButtonRef = useRef<HTMLButtonElement>(null);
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
  // A size can carry its own old price; otherwise the product's belongs to sizes sold at the product's price.
  const usesProductPrice = !variant || variants.length <= 1 || variant.price.amount === product.price.amount;
  const baseCompare = variant?.compareAtPrice?.amount ?? (usesProductPrice ? product.compareAtPrice?.amount : undefined);
  // Only show a strike-through price when it is really higher than the size's own price.
  const compareAmount = baseCompare && baseCompare > basePrice ? baseCompare + framePrice : null;
  const discountPercent = compareAmount ? Math.round((1 - currentPrice / compareAmount) * 100) : 0;
  const sizeForCart = variant && variant.title !== "Default" ? variant.title : undefined;

  const saving = compareAmount ? compareAmount - currentPrice : 0;

  const addTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const line = {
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
  };

  const handleAdd = () => {
    addItem(line);
    openCart();
    setAdded(true);
    if (addTimer.current) clearTimeout(addTimer.current);
    addTimer.current = setTimeout(() => setAdded(false), 2000);
  };

  // Sets the quantity rather than adding to it, so coming back and pressing again does not double the order.
  const handleBuyNow = () => {
    addItem(line, { replace: true });
    router.push("/checkout");
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: product.name, url }).catch(() => {});
      return;
    }
    navigator.clipboard?.writeText(url).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }).catch(() => {});
  };

  const whatsapp = whatsappLink(
    WHATSAPP_NUMBER,
    `Hello, I have a question about ${[product.name, sizeForCart].filter(Boolean).join(", ")} (${formatPrice(currentPrice, product.price.currency)}).`,
  );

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

  // Phones: the buy bar shows while the panel's own button is off screen.
  useEffect(() => {
    const el = buyButtonRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setBuyButtonInView(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href={`/collections/${collectionSlug}`}>{collectionName}</Link><span>/</span><span>{product.name}</span>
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

        <div className={`product-information ${productStyles.panel}`}>
          {productTags(product).isNew ? <span className={productStyles.newTag}>New</span> : null}
          <h1 className={productStyles.title}>{product.name}</h1>
          <p className={productStyles.priceRow}>
            <span className={compareAmount ? productStyles.priceSale : undefined}>{formatPrice(currentPrice, product.price.currency)}</span>
            {compareAmount ? (
              <>
                <s>{formatPrice(compareAmount, product.price.currency)}</s>
                <span className={productStyles.saving}>Save {formatPrice(saving, product.price.currency)} ({discountPercent}%)</span>
              </>
            ) : null}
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

          <div className={productStyles.buyRow}>
            <div className="quantity-stepper" role="group" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={14} /></button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" aria-label="Increase quantity" disabled={quantity >= MAX_QUANTITY} onClick={() => setQuantity((value) => Math.min(MAX_QUANTITY, value + 1))}><Plus size={14} /></button>
            </div>
            <button
              type="button"
              className={`${productStyles.heart} ${saved ? productStyles.heartSaved : ""}`}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
              onClick={() => toggleSaved(product.slug)}
            >
              <Heart size={18} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
              {saved ? "Saved" : "Save"}
            </button>
          </div>
          <div className={productStyles.buyButtons}>
            <button ref={buyButtonRef} type="button" className={productStyles.addButton} onClick={handleAdd}>{added ? "Added to bag" : "Add to bag"}</button>
            <button type="button" className={productStyles.buyNow} onClick={handleBuyNow}>Buy now</button>
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={productStyles.whatsapp}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" /> Ask on WhatsApp
              </a>
            ) : null}
          </div>

          <ul className={productStyles.facts}>
            <li><Banknote size={18} strokeWidth={1.5} aria-hidden="true" /> Cash on delivery</li>
            <li><Truck size={18} strokeWidth={1.5} aria-hidden="true" /> {DELIVERY_TIME}</li>
            <li><PackageCheck size={18} strokeWidth={1.5} aria-hidden="true" /> Free delivery over {formatRs(FREE_DELIVERY_THRESHOLD)}</li>
            <li><RotateCcw size={18} strokeWidth={1.5} aria-hidden="true" /> <Link href="/pages/returns">{RETURN_WINDOW_DAYS}-day returns</Link></li>
          </ul>

          <div className={productStyles.helpLinks}>
            {hasSizeChoice(variants) ? null : (
              <button type="button" onClick={() => setSizeGuideOpen(true)}><Ruler size={16} strokeWidth={1.5} aria-hidden="true" /> Size guide</button>
            )}
            <Link href="/pages/contact"><HelpCircle size={16} strokeWidth={1.5} aria-hidden="true" /> Ask a question</Link>
            <button type="button" onClick={handleShare} aria-live="polite">
              {linkCopied ? <Check size={16} strokeWidth={1.5} aria-hidden="true" /> : <Share2 size={16} strokeWidth={1.5} aria-hidden="true" />}
              {linkCopied ? "Link copied" : "Share"}
            </button>
          </div>
        </div>

        <div className={productStyles.infoColumn}>
          <ProductInfoSections product={product} reviews={reviews} sku={variant?.sku} />
        </div>
      </div>

      {recentlyViewed.length ? <ProductShelf title="Recently viewed" products={recentlyViewed.slice(0, 4)} /> : null}
      <ProductShelf title="You may also like" products={recommendedProducts.filter((item) => item.id !== product.id).slice(0, 4)} />

      <div className={`mobile-sticky-buy ${productStyles.buyBar} ${buyButtonInView ? productStyles.buyBarHidden : ""}`} inert={buyButtonInView}>
        <div className={productStyles.buyBarText}>
          <span>{sizeForCart ?? product.name}</span>
          <strong>{formatPrice(currentPrice, product.price.currency)}</strong>
        </div>
        <button type="button" onClick={handleAdd}>{added ? "Added to bag" : "Add to bag"}</button>
      </div>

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

type InfoSection = "description" | "reviews" | "delivery" | "returns";

/** Description, reviews, delivery and returns under the photos. Description starts open. */
function ProductInfoSections({ product, reviews, sku }: { product: ProductDto; reviews: ReviewDto[]; sku?: string }) {
  const [open, setOpen] = useState<InfoSection[]>(["description"]);
  const sections: [InfoSection, string][] = [
    ["description", "Description"],
    ["reviews", reviews.length ? `Reviews (${reviews.length})` : "Reviews"],
    ["delivery", "Delivery"],
    ["returns", "Returns"],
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
                  <ProductTabContent tab={key} product={product} reviews={reviews} sku={sku} />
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
      <div className="product-shelf-heading"><h2>{title}</h2></div>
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

function ProductTabContent({ tab, product, reviews = [], sku }: { tab: InfoSection; product: ProductDto; reviews?: ReviewDto[]; sku?: string }) {
  if (tab === "description") {
    return (
      <>
        <p>{product.description ?? `${product.name} from our home collection.`}</p>
        <ProductSpecs product={product} sku={sku} />
        <p className={productStyles.colourNote}>Colours can look slightly different on screen.</p>
      </>
    );
  }
  if (tab === "reviews") {
    if (!reviews.length) {
      return (
        <p>There are no reviews yet for this product.</p>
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
  if (tab === "delivery") {
    return <p>We deliver across Pakistan in {DELIVERY_TIME}. Delivery is {formatRs(DELIVERY_FEE)}, and free on orders over {formatRs(FREE_DELIVERY_THRESHOLD)}.</p>;
  }
  return (
    <p>
      Return or exchange most items within {RETURN_WINDOW_DAYS} days of delivery, unused and in their original packaging.{" "}
      <Link href="/pages/returns" className={productStyles.textLink}>Read the return policy</Link>
    </p>
  );
}
