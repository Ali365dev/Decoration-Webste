"use client";

import type { ProductDto } from "@dec-walls/types";
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { usePointerOnly } from "@/hooks/use-pointer-only";
import { isNewDesign } from "@/lib/landing-design";
import styles from "./collection-tabs.module.css";

type Tab = { label: string; collectionSlug: string };

/** Fade-out time for the outgoing row; keep in sync with .collection-tabs-grid in globals.css. */
const OUT_MS = 320;
/** Gap between cards in px; keep in sync with --gap in collection-tabs.module.css. */
const GAP = 24;
/** Drift speed of the auto-scroll, in px per millisecond (about 32px a second). */
const DRIFT = 0.032;
/** How long the drift waits after someone scrolls, swipes or uses the arrows. */
const RESUME_MS = 2600;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Tabbed product row. A grey button slides between the tabs; the row drifts
 * slowly and loops without a seam (the list is rendered twice and the scroll
 * position wraps by one set width). The drift pauses on hover, focus, touch,
 * while the section is off screen, and for reduced motion.
 */
export function CollectionTabs({
  tabs,
  productsBySlug,
  heading,
}: {
  tabs: Tab[];
  productsBySlug: Record<string, ProductDto[]>;
  /** Shown in place of the tab bar when there is only one tab. */
  heading?: string;
}) {
  const uid = useId();
  const titled = Boolean(heading) && tabs.length === 1;
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const swapTimer = useRef<number | undefined>(undefined);

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tablistRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  usePointerOnly(copyRef);
  const progressRef = useRef<HTMLSpanElement>(null);
  const [loop, setLoop] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // Drift state lives in refs so the animation frame never re-renders React.
  const pos = useRef(0);
  const hovering = useRef(false);
  const focused = useRef(false);
  const resumeAt = useRef(0);

  const products = productsBySlug[tabs[shown]?.collectionSlug ?? ""] ?? [];
  const activeTab = tabs[active];

  useEffect(() => () => window.clearTimeout(swapTimer.current), []);

  // ── Tabs ──

  const select = (index: number) => {
    if (index === active) return;
    setActive(index);
    window.clearTimeout(swapTimer.current);
    if (prefersReducedMotion()) {
      setShown(index);
      return;
    }
    setPhase("out");
    swapTimer.current = window.setTimeout(() => {
      setShown(index);
      setPhase("in");
    }, OUT_MS);
  };

  const onTabKey = (e: React.KeyboardEvent, index: number) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + tabs.length) % tabs.length;
    tabRefs.current[next]?.focus();
    select(next);
  };

  const placePill = useCallback(() => {
    const el = tabRefs.current[active];
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [active]);

  useLayoutEffect(() => {
    placePill();
    const el = tabRefs.current[active];
    const list = tablistRef.current;
    // Keep the active tab in view when the tab bar scrolls on small screens.
    if (el && list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: el.offsetLeft - 16, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, [placePill, active]);

  useEffect(() => {
    window.addEventListener("resize", placePill);
    document.fonts?.ready.then(placePill).catch(() => {});
    return () => window.removeEventListener("resize", placePill);
  }, [placePill]);

  // ── Row: measure whether it can loop ──

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const set = setRef.current;
    if (!viewport || !set) return;
    const measure = () => {
      const fits = set.offsetWidth <= viewport.clientWidth + 1;
      setOverflows(!fits);
      setLoop(!fits && products.length > 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(set);
    return () => ro.disconnect();
  }, [products.length, shown]);

  // A new tab starts from the first product.
  useLayoutEffect(() => {
    pos.current = 0;
    if (viewportRef.current) viewportRef.current.scrollLeft = 0;
  }, [shown]);

  // ── Row: drift, wrap and progress ──

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const reduce = prefersReducedMotion();
    let onScreen = true;
    let frame = 0;
    let last = performance.now();

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
    });
    io.observe(viewport);

    const cycle = () => (setRef.current?.offsetWidth ?? 0) + GAP;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 120);
      last = now;
      const width = cycle();

      // Follow the user when they scroll or swipe the row themselves.
      if (Math.abs(viewport.scrollLeft - pos.current) > 2) pos.current = viewport.scrollLeft;

      const idle = now >= resumeAt.current;
      const drifting =
        loop && !reduce && onScreen && idle && !hovering.current && !focused.current &&
        phase === "idle" && document.visibilityState === "visible";

      if (drifting) {
        pos.current += DRIFT * dt;
        viewport.scrollLeft = pos.current;
      }
      // The second copy is identical, so jumping back one set width is invisible.
      if (loop && idle && width > GAP && pos.current >= width) {
        pos.current -= width;
        viewport.scrollLeft = pos.current;
      }

      const progress = progressRef.current;
      if (progress) {
        const span = loop ? width : Math.max(1, viewport.scrollWidth - viewport.clientWidth);
        const ratio = loop ? (pos.current % width) / width : pos.current / span;
        progress.style.transform = `scaleX(${Math.min(1, Math.max(0.04, ratio))})`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [loop, phase]);

  const pause = (ms = RESUME_MS) => {
    resumeAt.current = performance.now() + ms;
  };

  const step = (dir: 1 | -1) => {
    const viewport = viewportRef.current;
    const card = setRef.current?.firstElementChild as HTMLElement | null;
    if (!viewport || !card) return;
    const distance = card.offsetWidth + GAP;
    const width = (setRef.current?.offsetWidth ?? 0) + GAP;
    pause();
    // Going back from the very start: hop to the same spot in the second copy first.
    if (dir < 0 && loop && viewport.scrollLeft < distance) {
      viewport.scrollLeft += width;
      pos.current = viewport.scrollLeft;
    }
    viewport.scrollBy({ left: dir * distance, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const renderSet = (copy: boolean) =>
    products.map((product, index) => (
      <div
        key={`${shown}-${copy ? "b" : "a"}-${product.id}`}
        className={`${styles.slide} ${phase === "in" ? "collection-tabs-item" : ""}`}
        style={phase === "in" ? { animationDelay: `${Math.min(index, 6) * 70}ms` } : undefined}
        onAnimationEnd={(e) => {
          if (!copy && e.target === e.currentTarget && index === Math.min(products.length - 1, 6)) {
            setPhase("idle");
          }
        }}
      >
        <ProductCard product={product} />
      </div>
    ));

  return (
    <section className={styles.section} aria-label={activeTab ? `${activeTab.label} products` : "Products"}>
      <div className={`container-page ${isNewDesign ? styles.wide : ""}`}>
        <div className={styles.head}>
          {titled ? (
            <h2 id={`${uid}-title`} className={styles.heading}>{heading}</h2>
          ) : (
          <div ref={tablistRef} role="tablist" aria-label="Product collections" className={styles.tabs}>
            {pill ? (
              <span
                aria-hidden="true"
                className={styles.pill}
                style={{ width: pill.width, transform: `translateX(${pill.left}px)` }}
              />
            ) : null}
            {tabs.map((tab, index) => {
              const isActive = index === active;
              return (
                <button
                  key={`${tab.label}-${index}`}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${uid}-tab-${index}`}
                  aria-selected={isActive}
                  aria-controls={`${uid}-panel`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => select(index)}
                  onKeyDown={(e) => onTabKey(e, index)}
                  className={`${styles.tab} ${isActive ? styles.tabActive : ""}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          )}

          <div className={styles.controls}>
            {overflows ? (
              <>
                <button type="button" className={styles.arrow} onClick={() => step(-1)} aria-label="Previous products">
                  <ArrowLeft size={18} strokeWidth={1.5} />
                </button>
                <button type="button" className={styles.arrow} onClick={() => step(1)} aria-label="Next products">
                  <ArrowRight size={18} strokeWidth={1.5} />
                </button>
              </>
            ) : null}
            {activeTab ? (
              <Link href={`/collections/${activeTab.collectionSlug}`} className={styles.viewAll}>
                View all
                <ArrowUpRight size={16} strokeWidth={1.5} />
              </Link>
            ) : null}
          </div>
        </div>

        <div
          id={`${uid}-panel`}
          role={titled ? "group" : "tabpanel"}
          aria-labelledby={titled ? `${uid}-title` : `${uid}-tab-${active}`}
          aria-busy={phase === "out"}
          className={`collection-tabs-grid ${phase === "out" ? "is-out" : ""}`}
        >
          <div
            ref={viewportRef}
            className={styles.viewport}
            onMouseEnter={() => (hovering.current = true)}
            onMouseLeave={() => {
              hovering.current = false;
              pause(800);
            }}
            onFocus={() => (focused.current = true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focused.current = false;
            }}
            onPointerDown={() => pause()}
            onTouchStart={() => pause(60_000)}
            onTouchEnd={() => pause()}
            onWheel={(e) => {
              if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) pause();
            }}
          >
            <div className={styles.track}>
              <div ref={setRef} className={styles.set}>
                {renderSet(false)}
              </div>
              {loop ? (
                // A second copy for the seamless loop; hidden from keyboards and screen readers.
                <div ref={copyRef} className={styles.set} aria-hidden="true">
                  {renderSet(true)}
                </div>
              ) : null}
            </div>
          </div>
          {overflows ? (
            <span className={styles.progress} aria-hidden="true">
              <span ref={progressRef} className={styles.progressFill} />
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
