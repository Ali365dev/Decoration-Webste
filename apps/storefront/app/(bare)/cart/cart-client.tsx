"use client";

import { BrandLogo } from "@/components/layout/brand-logo";
import { isNewDesign } from "@/lib/landing-design";
import type { ProductDto } from "@dec-walls/types";
import { CheckoutSteps } from "@/components/cart/checkout-steps";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Truck } from "lucide-react";
import { useCart, type CartItem } from "@/app/cart-context";
import { CouponField } from "@/components/cart/coupon-field";
import { useCoupon } from "@/hooks/use-coupon";
import { MAX_QUANTITY } from "@/lib/bag";
import { describeLine } from "@/lib/cart-line";
import { ProductCard } from "@/components/product/product-card";
import { deliveryFee, formatRs, FREE_DELIVERY_THRESHOLD } from "@/lib/money";
import { DELIVERY_TIME, RETURN_WINDOW_DAYS } from "@/lib/store-facts";
import s from "./cart.module.css";

export function CartClient({ recommendations }: { recommendations: ProductDto[] }) {
  const { ready, items, removeItem, restoreItem, updateQuantity, subtotal, totalItems, laterItems, saveForLater, moveToBag, removeLater } = useCart();
  const coupon = useCoupon();

  const shippingFee = deliveryFee(subtotal);
  const total = subtotal + shippingFee - coupon.discount;
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  // The last removed line, offered back until it is undone or something else is removed.
  const [removed, setRemoved] = useState<{ item: CartItem; index: number } | null>(null);
  const remove = (item: CartItem, index: number) => {
    removeItem(item.id);
    setRemoved({ item, index });
  };
  const undo = () => {
    if (removed) restoreItem(removed.item, removed.index);
    setRemoved(null);
  };

  // Phones: a bar with the total and Checkout shows while the summary's own
  // Checkout button is still further down the page, and hides once it is
  // reached (so it never covers the recommendations or the footer).
  const checkoutRef = useRef<HTMLAnchorElement>(null);
  const [checkoutVisible, setCheckoutVisible] = useState(true);
  useEffect(() => {
    const el = checkoutRef.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Show the bar only while the summary's button is still below the screen.
      setCheckoutVisible(el.getBoundingClientRect().top < window.innerHeight - 40);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items.length > 0]);

  return (
    <div className={s.page}>
      <header className={s.topBar}>
        <Link href="/" aria-label="Dec Walls home">
          {isNewDesign ? (
            <BrandLogo className="text-[24px] text-ink" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/home/logo.svg" alt="Dec Walls" className={s.logo} />
          )}
        </Link>
        <CheckoutSteps current="bag" />
        <Link href="/" className={s.backLink}>
          <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          Continue shopping
        </Link>
      </header>

      <div className={s.main}>
        <div className={s.titleRow}>
          <h1 className={s.pageTitle}>Your bag</h1>
          {items.length > 0 && (
            <span className={s.titleCount}>
              {totalItems} {totalItems === 1 ? "piece" : "pieces"}
            </span>
          )}
        </div>

        {removed && (
          <div className={s.undo} role="status">
            <span>{removed.item.name} removed</span>
            <button type="button" className={s.textBtn} onClick={undo}>Undo</button>
          </div>
        )}

        {!ready ? (
          <div className={s.loading} aria-busy="true" />
        ) : items.length === 0 ? (
          <section className={s.empty}>
            <ShoppingBag size={24} strokeWidth={1.5} aria-hidden="true" className={s.emptyIcon} />
            <h2 className={s.emptyTitle}>Your bag is empty</h2>
            <p className={s.emptyText}>Pieces you add will wait here until you check out.</p>
            <Link href="/collections/new-in" className={s.primaryBtn}>
              Shop new in
            </Link>
          </section>
        ) : (
          <div className={s.cols}>
            <section aria-label="Items in your bag">
              <ul className={s.items}>
                {items.map((item, index) => (
                  <li key={item.id} className={s.item}>
                    <Link href={`/products/${item.slug}`} className={s.thumb} tabIndex={-1} aria-hidden="true">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.imageUrl} alt="" />
                      ) : (
                        <ShoppingBag size={20} strokeWidth={1.5} />
                      )}
                    </Link>

                    <div className={s.itemBody}>
                      <div className={s.itemTop}>
                        <div className={s.itemText}>
                          <Link href={`/products/${item.slug}`} className={s.itemName}>
                            {item.name}
                          </Link>
                          {describeLine(item.size, item.addons) && <p className={s.itemMeta}>{describeLine(item.size, item.addons)}</p>}
                          {item.quantity > 1 && <p className={s.itemUnit}>{formatRs(item.price)} each</p>}
                        </div>
                        <span className={s.lineTotal}>{formatRs(item.price * item.quantity)}</span>
                      </div>

                      <div className={s.itemBottom}>
                        <div className={s.stepper} role="group" aria-label={`Quantity of ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={14} strokeWidth={1.5} />
                          </button>
                          <span aria-live="polite">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            disabled={item.quantity >= MAX_QUANTITY}
                            aria-label="Increase quantity"
                          >
                            <Plus size={14} strokeWidth={1.5} />
                          </button>
                        </div>
                        <div className={s.itemActions}>
                          <button type="button" className={s.textBtn} onClick={() => saveForLater(item.id)} aria-label={`Save ${item.name} for later`}>Save for later</button>
                          <button type="button" className={s.textBtn} onClick={() => remove(item, index)} aria-label={`Remove ${item.name}`}>Remove</button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <aside className={s.summary} aria-label="Order summary">
              <h2 className={s.summaryTitle}>Summary</h2>

              <div className={s.delivery}>
                <p className={s.deliveryText}>
                  <Truck size={16} strokeWidth={1.5} aria-hidden="true" />
                  {shippingFee === 0 ? (
                    <span>Free delivery on this order</span>
                  ) : (
                    <span>
                      <strong>{formatRs(remaining)}</strong> away from free delivery
                    </span>
                  )}
                </p>
                <div className={s.track} aria-hidden="true">
                  <div className={s.fill} style={{ transform: `scaleX(${progress / 100})` }} />
                </div>
              </div>

              <CouponField coupon={coupon} />

              <dl className={s.rows}>
                <div className={s.row}>
                  <dt>Subtotal</dt>
                  <dd>{formatRs(subtotal)}</dd>
                </div>
                {coupon.discount > 0 && (
                  <div className={s.row}>
                    <dt>Discount</dt>
                    <dd>−{formatRs(coupon.discount)}</dd>
                  </div>
                )}
                <div className={s.row}>
                  <dt>Delivery</dt>
                  <dd>{shippingFee === 0 ? "Free" : formatRs(shippingFee)}</dd>
                </div>
                <div className={`${s.row} ${s.totalRow}`}>
                  <dt>Total</dt>
                  <dd>{formatRs(total)}</dd>
                </div>
              </dl>

              <Link ref={checkoutRef} href="/checkout" className={s.primaryBtn}>
                Checkout
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <p className={s.note}>Pay cash on delivery. {DELIVERY_TIME} across Pakistan, with {RETURN_WINDOW_DAYS}-day returns.</p>
            </aside>

            <div className={`${s.stickyBar} ${checkoutVisible ? s.stickyHidden : ""}`} aria-hidden={checkoutVisible}>
              <div className={s.stickyTotal}>
                <span>Total</span>
                <strong>{formatRs(total)}</strong>
              </div>
              <Link href="/checkout" className={s.primaryBtn} tabIndex={checkoutVisible ? -1 : undefined}>
                Checkout
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {laterItems.length > 0 && (
          <section className={s.later} aria-labelledby="later-title">
            <h2 id="later-title" className={s.recsTitle}>Saved for later</h2>
            <ul className={s.laterGrid}>
              {laterItems.map((item) => (
                <li key={item.id} className={s.laterItem}>
                  <Link href={`/products/${item.slug}`} className={s.laterThumb} tabIndex={-1} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <ShoppingBag size={20} strokeWidth={1.5} />}
                  </Link>
                  <div className={s.itemText}>
                    <Link href={`/products/${item.slug}`} className={s.itemName}>{item.name}</Link>
                    {describeLine(item.size, item.addons) && <p className={s.itemMeta}>{describeLine(item.size, item.addons)}</p>}
                    <p className={s.itemUnit}>{formatRs(item.price)}</p>
                    <div className={s.itemActions}>
                      <button type="button" className={s.textBtn} onClick={() => moveToBag(item.id)} aria-label={`Move ${item.name} to bag`}>Move to bag</button>
                      <button type="button" className={s.textBtn} onClick={() => removeLater(item.id)} aria-label={`Remove ${item.name} from saved`}>Remove</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {recommendations.length > 0 && (
          <section className={s.recs}>
            <div className={s.recsHead}>
              <h2 className={s.recsTitle}>You may also like</h2>
              <Link href="/collections/new-in" className={s.recsLink}>
                View all
              </Link>
            </div>
            <div className={s.recsGrid}>
              {recommendations.slice(0, 4).map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
