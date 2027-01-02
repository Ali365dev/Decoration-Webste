"use client";

import { useEffect, useRef, useState } from "react";
import type { NavItemDto } from "@dec-walls/types";
import { StoreHeader } from "@/components/layout/store-header";

export function StickyHeader({
  navigation,
}: {
  navigation: NavItemDto[];
}) {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      // A header that was just removed (on the way to checkout) reports 0: keep the last real height.
      if (entry && entry.contentRect.height > 0) {
        document.documentElement.style.setProperty(
          "--header-h",
          `${Math.round(entry.contentRect.height)}px`,
        );
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      // While the pinned hero still covers the top of the viewport, keep the
      // header shown. Otherwise the programmatic scroll during slide snaps
      // reads as "scrolling down" and hides/re-shows the bar — the flicker.
      const hero = document.querySelector<HTMLElement>(".hero-fp");
      const overHero = hero ? hero.getBoundingClientRect().bottom > 80 : false;
      // Don't hide until past 80px so it doesn't flicker at the top
      if (y > 80 && !overHero) {
        setHidden(y > lastY.current);
      } else {
        setHidden(false);
      }
      lastY.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // How much of the top of the screen the header covers right now, so pinned
  // content (the product gallery) can sit just below it.
  useEffect(() => {
    document.documentElement.style.setProperty("--header-offset", hidden ? "0px" : "var(--header-h, 0px)");
  }, [hidden]);

  return (
    <div
      ref={wrapRef}
      className="sticky top-0 z-50 transition-transform duration-300 ease-[ease]"
      style={{ transform: hidden ? "translateY(-100%)" : "translateY(0)" }}
    >
      <StoreHeader navigation={navigation} />
    </div>
  );
}
