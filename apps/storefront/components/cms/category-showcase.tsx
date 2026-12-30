"use client";

import type { ProductDto } from "@dec-walls/types";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { motion, useInView, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { CmsImage } from "@/components/cms/cms-image";
import { ProductCard } from "@/components/product/product-card";
import { usePointerOnly } from "@/hooks/use-pointer-only";
import { isNewDesign } from "@/lib/landing-design";

type CategoryNav = { label: string; href: string };

const GAP = 20;
const CARD_WIDTH_DESKTOP = 310;
const CARD_WIDTH_MOBILE = 230;
/** Fade-out time before products swap; matches .collection-tabs-grid in globals.css. */
const SWAP_OUT_MS = 320;
/** Speed of the automatic scroll in px per millisecond, and its wait after a swipe or arrow. Same as CollectionTabs. */
const DRIFT = 0.032;
const RESUME_MS = 2600;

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
  const setRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  usePointerOnly(copyRef);
  const [overflows, setOverflows] = useState(false);
  const [startPad, setStartPad] = useState(0);
  // Narrower cards on small screens so the carousel never overflows a phone
  // viewport while still keeping the "peek" of the next card.
  const [cardWidth, setCardWidth] = useState(CARD_WIDTH_DESKTOP);
  // The list is rendered twice so the row can scroll on without a visible end.
  const loop = overflows && products.length > 1;

  // Scroll state lives in refs so the animation frame never re-renders React.
  const pos = useRef(0);
  const hovering = useRef(false);
  const focused = useRef(false);
  const resumeAt = useRef(0);

  useEffect(() => {
    function recalc() {
      const vw = viewportRef.current?.clientWidth ?? 0;
      const width = window.innerWidth < 640 ? CARD_WIDTH_MOBILE : CARD_WIDTH_DESKTOP;
      setCardWidth(width);
      const localStep = width + GAP;
      const totalW = products.length * localStep - GAP;
      const overflow = totalW - vw;
      setOverflows(overflow > 0);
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
      return;
    }
    setPhase("out");
    swapTimer.current = window.setTimeout(() => {
      setShownIndex(index);
      setPhase("in");
    }, SWAP_OUT_MS);
  }

  // A new category starts from its first product.
  useLayoutEffect(() => {
    pos.current = 0;
    if (viewportRef.current) viewportRef.current.scrollLeft = 0;
  }, [shownIndex]);

  const cycle = () => (setRef.current?.offsetWidth ?? 0) + GAP;

  // Scrolls the row slowly by itself. Waits while someone points at it, tabs into it or swipes it,
  // while it is off screen, and for people who prefer less motion.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !loop || !isNewDesign) return;
    let onScreen = false;
    let frame = 0;
    let last = performance.now();
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
    });
    observer.observe(viewport);

    const tick = (now: number) => {
      const elapsed = Math.min(now - last, 120);
      last = now;
      if (Math.abs(viewport.scrollLeft - pos.current) > 2) pos.current = viewport.scrollLeft;
      if (now >= resumeAt.current) {
        if (!reduceMotion && onScreen && phase === "idle" && !hovering.current && !focused.current) {
          pos.current += DRIFT * elapsed;
          viewport.scrollLeft = pos.current;
        }
        // The second copy is identical, so jumping back one full list is invisible.
        const width = cycle();
        if (width > GAP && pos.current >= width) {
          pos.current -= width;
          viewport.scrollLeft = pos.current;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [loop, phase, reduceMotion]);

  function pause(ms = RESUME_MS) {
    resumeAt.current = performance.now() + ms;
  }

  function step(direction: 1 | -1) {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const distance = cardWidth + GAP;
    pause();
    // Hop to the same spot in the other copy first when the step would run past an end.
    if (loop && direction < 0 && viewport.scrollLeft < distance) viewport.scrollLeft += cycle();
    if (loop && direction > 0 && viewport.scrollLeft >= cycle()) viewport.scrollLeft -= cycle();
    pos.current = viewport.scrollLeft;
    viewport.scrollBy({ left: direction * distance, behavior: reduceMotion ? "auto" : "smooth" });
  }

  const renderSet = (copy: boolean) =>
    products.map((product, index) => (
      <div
        // Re-key per category so each switch replays the entrance animation.
        key={`${shownIndex}-${product.id}`}
        className={`shrink-0 ${phase === "in" || rowSeen ? "collection-tabs-item" : "showcase-card-pending"}`}
        style={{ width: cardWidth, animationDelay: `${Math.min(index, 5) * 80}ms` }}
        onAnimationEnd={(e) => {
          if (!copy && e.target === e.currentTarget && index === Math.min(products.length - 1, 5)) {
            setPhase("idle");
          }
        }}
      >
        <ProductCard product={product} centered compact />
      </div>
    ));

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
                  className={`showcase-nav-link text-center text-[12px] font-medium uppercase tracking-[0.13em] transition-colors duration-300 ${
                    isActive ? "text-[#c2410c]" : "text-body hover:text-[#c2410c]"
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
                  className={`shrink-0 whitespace-nowrap rounded-pill border px-4 py-2 text-[12px] font-medium uppercase tracking-[0.1em] transition-colors duration-200 ${
                    isActive
                      ? "border-[#c2410c] bg-[#c2410c] text-white"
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
            onMouseEnter={() => (hovering.current = true)}
            onMouseLeave={() => {
              hovering.current = false;
              pause(800);
            }}
            onFocus={(e) => (focused.current = e.target.matches(":focus-visible"))}
            onBlur={() => (focused.current = false)}
            onTouchStart={() => pause(60_000)}
            onTouchEnd={() => {
              // Phones also send mouse-enter on a tap, with no mouse-leave after it.
              hovering.current = false;
              pause();
            }}
            onTouchCancel={() => pause()}
            onWheel={(e) => {
              if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) pause();
            }}
            className="overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 pb-10 pt-6 [-ms-overflow-style:none] [scrollbar-width:none] sm:mr-4 sm:px-6 [&::-webkit-scrollbar]:hidden"
          >
            <div
              aria-busy={phase === "out"}
              className={`collection-tabs-grid ${phase === "out" ? "is-out" : ""}`}
            >
              <div className="flex w-max gap-5" style={{ paddingLeft: startPad }}>
                <div ref={setRef} className="flex gap-5">{renderSet(false)}</div>
                {loop ? (
                  <div ref={copyRef} className="flex gap-5" aria-hidden="true">{renderSet(true)}</div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Left arrow */}
          {overflows && (
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous products"
              style={{ top: `calc(1.5rem + ${(cardWidth * 4) / 6}px)`, transform: "translateY(-50%)" }}
              className="absolute left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper shadow-md transition-all duration-200 hover:border-ink hover:bg-ink hover:text-white"
            >
              <ChevronRight size={18} strokeWidth={2} className="rotate-180" />
            </button>
          )}

          {/* Right arrow */}
          {overflows && (
            <button
              type="button"
              onClick={() => step(1)}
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
