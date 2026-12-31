"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { SECTION_BUTTON, SECTION_HEADING } from "@/components/cms/section-styles";
import styles from "./framed-wall-art.module.css";

type Piece = { id: string; name: string; href: string; image: string; price: string };

/** Same condition as in the stylesheet: the section keeps its own height and a swipe or a thumbnail changes the piece. */
const STILL = "(max-width: 1023px), (prefers-reduced-motion: reduce), (max-height: 559px)";

/** How far a finger has to travel, in pixels, before the next piece comes in. */
const SWIPE = 40;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

type Props = { heading: string; pieces: Piece[]; collectionHref: string; collectionLabel: string };

export function FramedWallArtView({ heading, pieces, collectionHref, collectionLabel }: Props) {
  const [active, setActive] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<number | null>(null);
  const last = pieces.length - 1;

  useEffect(() => {
    const still = window.matchMedia(STILL);
    let frame = 0;
    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      if (!section || still.matches) return;
      const travel = section.offsetHeight - window.innerHeight;
      // Scrolling only picks the piece; the change then plays to its end, so no stop leaves two half pictures.
      if (travel > 0) setActive(Math.round(clamp(-section.getBoundingClientRect().top / travel) * last));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [last]);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !window.matchMedia(STILL).matches) return;
    swipeStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  // The picture follows the finger without a re-render, and gives only a little at the first and last piece.
  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    if (swipeStart.current === null) return;
    const moved = event.clientX - swipeStart.current;
    const atEnd = moved > 0 ? active === 0 : active === last;
    event.currentTarget.dataset.swiping = "";
    event.currentTarget.style.setProperty("--drag", `${atEnd ? moved * 0.2 : moved}px`);
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    if (swipeStart.current === null) return;
    const moved = event.clientX - swipeStart.current;
    swipeStart.current = null;
    delete artRef.current?.dataset.swiping;
    artRef.current?.style.removeProperty("--drag");
    // A cancelled swipe is the page scrolling instead, so the piece slides back.
    if (event.type === "pointerup" && Math.abs(moved) >= SWIPE) {
      setActive(Math.min(last, Math.max(0, active + (moved < 0 ? 1 : -1))));
    }
  }

  function choose(index: number) {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia(STILL).matches) {
      setActive(index);
      return;
    }
    const travel = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (travel * index) / last, behavior: "smooth" });
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="framed-wall-art"
      className={styles.section}
      style={{ "--steps": last } as CSSProperties}
    >
      <div className={styles.wall}>
        <h2 id="framed-wall-art" className={`${styles.heading} ${SECTION_HEADING}`}>{heading}</h2>

        <div
          ref={artRef}
          className={styles.art}
          onPointerDown={startSwipe}
          onPointerMove={moveSwipe}
          onPointerUp={endSwipe}
          onPointerCancel={endSwipe}
        >
          {pieces.map((piece, index) => (
            <div
              key={piece.id}
              className={styles.piece}
              data-place={index < active ? "before" : index > active ? "after" : "shown"}
              style={{ "--offset": index - active } as CSSProperties}
              aria-hidden={index !== active}
            >
              <Image src={piece.image} alt={piece.name} fill draggable={false} sizes="(min-width:640px) 45vw, 100vw" className={styles.photo} />
            </div>
          ))}
        </div>

        <div className={styles.details}>
          <div className={styles.labels}>
            {pieces.map((piece, index) => (
              <div key={piece.id} className={styles.label} data-active={index === active || undefined} inert={index !== active}>
                <h3 className={styles.name}>{piece.name}</h3>
                <p className={styles.price}>{piece.price}</p>
                <Link href={piece.href} className={`${styles.button} ${SECTION_BUTTON}`}>View this piece</Link>
              </div>
            ))}
          </div>
          <div className={styles.thumbs} role="group" aria-label="Choose a piece">
            {pieces.map((piece, index) => (
              <button
                key={piece.id}
                type="button"
                aria-label={piece.name}
                aria-pressed={index === active}
                onClick={() => choose(index)}
                className={styles.thumb}
              >
                <Image src={piece.image} alt="" fill sizes="56px" className={styles.photo} />
              </button>
            ))}
          </div>
          <Link href={collectionHref} className={styles.all}>{collectionLabel}</Link>
        </div>
      </div>
    </section>
  );
}
