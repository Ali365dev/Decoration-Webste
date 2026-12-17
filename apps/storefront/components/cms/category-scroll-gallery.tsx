"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CmsImage } from "@/components/cms/cms-image";
import { useIsomorphicLayoutEffect } from "@/hooks/use-isomorphic-layout-effect";

type Tile = { label: string; href: string; image: string; badge?: string; ctaLabel?: string };

// 3 cards + 2 gaps (16px each) = section width on desktop.
// card = (100% - 32px) / 3  →  33.333% - 10.667px
// 6 cards + 5 gaps = 2×section + 16px → GSAP distance = section + 16px,
// which is exactly the offset to the first pixel of card 4. Perfect alignment.
const DESKTOP_CARD = "calc(33.333% - 10.667px)";
const MOBILE_CARD  = "calc(100vw - 48px)";

export function CategoryScrollGallery({
  eyebrow,
  tiles,
}: {
  eyebrow?: string;
  tiles: Tile[];
}) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef   = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [cardWidth, setCardWidth] = useState(MOBILE_CARD);

  useEffect(() => {
    function recalc() {
      setCardWidth(window.innerWidth >= 1024 ? DESKTOP_CARD : MOBILE_CARD);
    }
    recalc();
    window.addEventListener("resize", recalc);
    return () => window.removeEventListener("resize", recalc);
  }, []);

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    const track   = trackRef.current;
    if (!section || !track || tiles.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    let pinnedST: ScrollTrigger | undefined;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px)", () => {
        const getDistance = () => Math.max(0, track.scrollWidth - section.clientWidth);

        const tween = gsap.to(track, {
          x: () => -getDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${getDistance()}`,
            scrub: true,
            pin: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => setProgress(self.progress),
          },
        });

        pinnedST = tween.scrollTrigger ?? undefined;

        return () => {
          pinnedST?.kill();
          tween.kill();
          pinnedST = undefined;
        };
      });
    }, section);

    return () => {
      pinnedST?.kill(); // removes pin spacer before ctx.revert touches the DOM
      ctx.revert();
    };
  }, [tiles.length]);

  return (
    <div ref={sectionRef} className="lg:flex lg:h-[770px] lg:max-h-[770px] lg:flex-col lg:justify-center">
      {eyebrow ? (
        <div className="px-6 pb-5 pt-10 sm:px-10 md:pt-12">
          <h2 className="text-[length:var(--page-title-size)] font-medium leading-[1.3] tracking-[var(--heading-letter-spacing)] text-ink">{eyebrow}</h2>
        </div>
      ) : null}

      <div className="lg:overflow-hidden">
        <div
          ref={trackRef}
          className="flex gap-4 px-6 overflow-x-auto scroll-px-6 will-change-transform snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:gap-1 lg:px-0 lg:overflow-visible lg:snap-none"
        >
          {/* 200px left spacer — desktop only, keeps first card off the left edge */}
          <div className="hidden shrink-0 lg:block" style={{ width: "200px" }} aria-hidden="true" />


          {tiles.map((tile) => (
            <article
              key={tile.href + tile.label}
              className="group shrink-0 snap-start"
              style={{ width: cardWidth }}
            >
              {/* Image frame — aspect ratio matches reference: padding-bottom 125% */}
              <div className="relative overflow-hidden bg-canvas" style={{ aspectRatio: "3.9/4.6", maxHeight: "570px" }}>
                {/* Full-card link sits behind everything */}
                <Link
                  href={tile.href}
                  aria-label={`Navigate to ${tile.label}`}
                  className="absolute inset-0 z-10"
                />

                <CmsImage
                  src={tile.image}
                  alt={tile.label}
                  fill
                  sizes="(min-width:1024px) 33vw, 75vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />

                {/* Discount badge — top-left */}
                {tile.badge ? (
                  <div className="absolute left-0 top-0 z-20 bg-[#c2410c] px-3 py-2 text-[16px] font-semibold leading-none text-white">
                    {tile.badge}
                  </div>
                ) : null}

                {/* Shows the card is a link; the whole photo is already clickable */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-4 right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:translate-x-1"
                >
                  <ArrowRight size={18} strokeWidth={1.5} />
                </span>
              </div>

              {/* Card footer */}
              <div className="px-1 pb-4 pt-4">
                <h3 className="w-full text-[clamp(1.375rem,1.9vw,1.75rem)] font-medium leading-[1.25] tracking-[-0.01em] text-ink">
                  {tile.label}
                </h3>
                <Link
                  href={tile.href}
                  className="mt-1 inline-block py-1 text-[15px] font-medium text-ink underline decoration-1 underline-offset-4"
                >
                  {tile.ctaLabel ?? "Shop Now"}
                </Link>
              </div>
            </article>
          ))}

          {/* 400px right spacer — desktop only */}
          <div className="hidden shrink-0 lg:block" style={{ width: "400px" }} aria-hidden="true" />
        </div>

      </div>

      {/* Scroll progress bar — outside overflow-hidden so it's never clipped */}
      <div className="hidden lg:block mx-[200px] h-[2px] bg-line-soft" style={{ transform: "translateY(60px)" }}>
        <div
          className="h-full bg-ink"
          style={{ width: `${progress * 100}%`, transition: "none" }}
        />
      </div>
    </div>
  );
}
