"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/** A sideways list: swiped on a phone, moved by the arrows on larger screens when there is more to see. */
export function ScrollRow({ label, arrows, children }: { label: string; arrows: boolean; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const move = (direction: 1 | -1) => {
    const row = list.current;
    if (!row) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollBy({ left: direction * row.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  const arrow = "absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center text-ink transition-colors hover:text-[#c2410c] lg:grid";
  return (
    <div className="relative mx-auto max-w-[980px]">
      <ul ref={list} aria-label={label} className="flex snap-x gap-5 overflow-x-auto px-4 [scrollbar-width:none] lg:px-0">
        {children}
      </ul>
      {arrows ? (
        <>
          <button type="button" aria-label="Previous" onClick={() => move(-1)} className={`${arrow} -left-[60px]`}><ChevronLeft size={28} aria-hidden="true" /></button>
          <button type="button" aria-label="Next" onClick={() => move(1)} className={`${arrow} -right-[60px]`}><ChevronRight size={28} aria-hidden="true" /></button>
        </>
      ) : null}
    </div>
  );
}
