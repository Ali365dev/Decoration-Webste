"use client";

import type { ProductDto } from "@dec-walls/types";
import Link from "next/link";
import { useRef, useState, useEffect } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { motion, useInView, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { CmsImage } from "@/components/cms/cms-image";
import { ProductCard } from "@/components/product/product-card";

type CategoryNav = { label: string; href: string };

const GAP = 20;
const CARD_WIDTH_DESKTOP = 310;
const CARD_WIDTH_MOBILE = 230;
/** Fade-out time before products swap; matches .collection-tabs-grid in globals.css. */
const SWAP_OUT_MS = 320;

const EASE = [0.22, 1, 0.36, 1] as const;

const headingWords: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};
const headingWord: Variants = {
  hidden: { y: "110%" },
  shown: { y: "0%", transition: { duration: 0.9, ease: EASE } },
};
const navList: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};
const navItem: Variants = {
  hidden: { opacity: 0, x: -14 },
  shown: { opacity: 1, x: 0, transition: { duration: 0.55, ease: EASE } },
};

function slugFromHref(href: string) {
  return href.split("/").pop() ?? "";
}

export function CategoryShowcase({
  bannerImage,
  heading,
  ctaHref,
  ctaLabel,
  categoryTitle,
  categoryNav,
  defaultSlug,
  productsBySlug,
}: {
  bannerImage: string;
  heading: string;
  ctaHref: string;
  ctaLabel?: string;
  categoryTitle: string;
  categoryNav: CategoryNav[];
  defaultSlug: string;
  productsBySlug: Record<string, ProductDto[]>;
}) {
  const defaultIndex = Math.max(
    0,
    categoryNav.findIndex((item) => slugFromHref(item.href) === defaultSlug),
  );
  // activeIndex highlights the nav immediately; shownIndex swaps the products
  // after the outgoing row has faded (same switch animation as CollectionTabs).
  const [activeIndex, setActiveIndex] = useState(defaultIndex);
  const [shownIndex, setShownIndex] = useState(defaultIndex);
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const swapTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(swapTimer.current), []);
  const activeSlug = slugFromHref(categoryNav[shownIndex]?.href ?? "");
  const products = productsBySlug[activeSlug] ?? productsBySlug[defaultSlug] ?? [];

  // Banner parallax: the photo is taller than its frame and drifts slower
  // than the page while the banner crosses the viewport.
  const reduceMotion = useReducedMotion();
  const bannerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: bannerRef, offset: ["start end", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  const imageScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.12, 1.04, 1.12]);
  const textY = useTransform(scrollYProgress, [0, 1], ["30%", "-30%"]);
  const reveal = reduceMotion ? "shown" : "hidden";

  const viewportRef = useRef<HTMLDivElement>(null);
  // Cards rise in one after another the first time the row scrolls into view.
  const rowSeen = useInView(viewportRef, { once: true, amount: 0.2 });
  const [offset, setOffset] = useState(0);
  const [maxOffset, setMaxOffset] = useState(0);
  const [startPad, setStartPad] = useState(0);
  // Narrower cards on small screens so the carousel never overflows a phone
  // viewport while still keeping the "peek" of the next card.
  const [cardWidth, setCardWidth] = useState(CARD_WIDTH_DESKTOP);
  const step = cardWidth + GAP;

  useEffect(() => {
    function recalc() {
      const vw = viewportRef.current?.clientWidth ?? 0;
      const width = window.innerWidth < 640 ? CARD_WIDTH_MOBILE : CARD_WIDTH_DESKTOP;
      setCardWidth(width);
      const localStep = width + GAP;
      const totalW = products.length * localStep - GAP;
      const overflow = totalW - vw;
      setMaxOffset(Math.max(0, overflow));
      setStartPad(overflow <= 0 ? Math.max(0, Math.floor((vw - totalW) / 2)) : 0);
    }
    recalc();
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, [products.length]);

  function selectCategory(index: number) {
    if (index === activeIndex) return;
    setActiveIndex(index);
    window.clearTimeout(swapTimer.current);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShownIndex(index);
      setOffset(0);
      return;
    }
    setPhase("out");
    swapTimer.current = window.setTimeout(() => {
      setShownIndex(index);
      setOffset(0);
      setPhase("in");
    }, SWAP_OUT_MS);
  }

  function advance() {
    setOffset((prev) => Math.min(prev + step, maxOffset));
  }

  function retreat() {
    setOffset((prev) => Math.max(prev - step, 0));
  }

  // The row moves by transform, so map a horizontal swipe to one step.
  // Vertical drags fall through to page scroll.
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0];
    if (t) touchStart.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    const t = e.changedTouches[0];
    touchStart.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) advance();
    else retreat();
  }

  return (
    <section className="category-showcase bg-paper pb-5 pt-10 md:pt-14">
      {/* Hero banner */}
      <div
        ref={bannerRef}
        className="relative w-full overflow-hidden"
        style={{ minHeight: "clamp(460px, 76vh, 860px)" }}
      >
        <motion.div
          className="absolute inset-x-0 -inset-y-[14%]"
          style={reduceMotion ? undefined : { y: imageY, scale: imageScale }}
        >
          <CmsImage
            src={bannerImage}
            alt={heading}
            fill
            sizes="(max-width: 767px) 220vw, 100vw"
            className="object-cover object-center"
          />
        </motion.div>
        {/* Same warm wash as the hero: dark behind the copy, clear over the rest of the photo */}
        <div className="showcase-shade absolute inset-0" aria-hidden="true" />
        <motion.div
          className="absolute bottom-0 left-0 px-8 pb-10 md:px-14 md:pb-14"
          style={reduceMotion ? undefined : { y: textY }}
        >
          <motion.h2
            aria-label={heading}
            initial={reveal}
            whileInView="shown"
            viewport={{ once: true, amount: 0.6 }}
            variants={headingWords}
            className="flex flex-wrap gap-x-[0.28em] text-[clamp(2.5rem,5.4vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-white"
          >
            {heading.split(/\s+/).filter(Boolean).map((word, i) => (
              <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.16em]">
                <motion.span variants={headingWord} className="inline-block will-change-transform">
                  {word}
                </motion.span>
              </span>
            ))}
          </motion.h2>
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7, delay: 0.55, ease: EASE }}
          >
            <Link
              href={ctaHref}
              className="showcase-cta mt-3 inline-flex h-[52px] items-center gap-2.5 rounded-full bg-white px-7 text-[15px] font-medium text-ink"
            >
              {ctaLabel ?? "Shop Now"}
              <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* Category Nav + Products */}
      <div className="relative flex border-t border-line-soft">
        {/* Left sidebar */}
        <aside className="hidden w-[240px] shrink-0 border-r border-line-soft px-8 pb-12 pt-12 md:block lg:w-[270px] lg:px-10 lg:pt-[72px]">
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.8 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="mb-7 text-center text-[13px] font-bold uppercase tracking-[0.12em] text-ink"
          >
            {categoryTitle}
          </motion.p>
          <motion.nav
            aria-label={categoryTitle}
            initial={reveal}
            whileInView="shown"
            viewport={{ once: true, amount: 0.4 }}
            variants={navList}
            className="flex flex-col items-center gap-[16px]"
          >
            {categoryNav.map((item, index) => {
              const isActive = index === activeIndex;
              return (
                <motion.button
                  key={index}
                  variants={navItem}
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => selectCategory(index)}
                  className={`showcase-nav-link text-center text-[11px] font-medium uppercase tracking-[0.13em] transition-colors duration-300 ${
                    isActive ? "text-[#f05e2d]" : "text-body hover:text-[#f05e2d]"
                  }`}
                >
                  {item.label}
                </motion.button>
              );
            })}
          </motion.nav>
        </aside>

        {/* Carousel area */}
        <div className="relative min-w-0 flex-1">
          {/* Mobile category switcher: the sidebar nav above is hidden below md,
              so this horizontally scrollable pill row is the only way to pick
              a category on phones/tablets. */}
          <nav
            aria-label={categoryTitle}
            className="flex gap-2 overflow-x-auto px-4 pt-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
          >
            {categoryNav.map((item, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => selectCategory(index)}
                  className={`shrink-0 whitespace-nowrap rounded-pill border px-4 py-2 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors duration-200 ${
                    isActive
                      ? "border-[#f05e2d] bg-[#f05e2d] text-white"
                      : "border-line-soft text-body"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div
            ref={viewportRef}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            className="touch-pan-y overflow-hidden px-4 pb-10 pt-6 sm:mr-4 sm:px-6"
          >
            <div
              aria-busy={phase === "out"}
              className={`collection-tabs-grid ${phase === "out" ? "is-out" : ""}`}
            >
            <div
              className="flex gap-5"
              style={{
                paddingLeft: startPad,
                transform: `translateX(-${offset > 0 ? offset + 24 : offset}px)`,
                transition: "transform 500ms cubic-bezier(0.25, 0.46, 0.45, 0.94)",
                willChange: "transform",
              }}
            >
              {products.map((product, index) => (
                <div
                  // Re-key per category so each switch replays the entrance animation.
                  key={`${shownIndex}-${product.id}`}
                  className={`shrink-0 ${phase === "in" || rowSeen ? "collection-tabs-item" : "showcase-card-pending"}`}
                  style={{ width: cardWidth, animationDelay: `${Math.min(index, 5) * 80}ms` }}
                  onAnimationEnd={(e) => {
                    if (e.target === e.currentTarget && index === Math.min(products.length - 1, 5)) {
                      setPhase("idle");
                    }
                  }}
                >
                  <ProductCard product={product} centered compact />
                </div>
              ))}
            </div>
            </div>
          </div>

          {/* Left arrow */}
          {offset > 0 && (
            <button
              type="button"
              onClick={retreat}
              aria-label="Previous products"
              style={{ top: `calc(1.5rem + ${(cardWidth * 4) / 6}px)`, transform: "translateY(-50%)" }}
              className="absolute left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper shadow-md transition-all duration-200 hover:border-ink hover:bg-ink hover:text-white"
            >
              <ChevronRight size={18} strokeWidth={2} className="rotate-180" />
            </button>
          )}

          {/* Right arrow */}
          {offset < maxOffset && (
            <button
              type="button"
              onClick={advance}
              aria-label="Next products"
              style={{ top: `calc(1.5rem + ${(cardWidth * 4) / 6}px)`, transform: "translateY(-50%)" }}
              className="absolute right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper shadow-md transition-all duration-200 hover:border-ink hover:bg-ink hover:text-white"
            >
              <ChevronRight size={18} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
