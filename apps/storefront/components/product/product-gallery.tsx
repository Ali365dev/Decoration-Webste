"use client";

import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { isNewDesign } from "@/lib/landing-design";
import styles from "./product-detail.module.css";

export function ProductGallery({
  productName,
  photos,
  index,
  onIndexChange,
  onZoom,
  galleryRef,
}: {
  productName: string;
  photos: string[];
  index: number;
  onIndexChange: (index: number) => void;
  onZoom: () => void;
  galleryRef: RefObject<HTMLDivElement | null>;
}) {
  const touchStart = useRef<number | null>(null);
  const zoom = useHoverZoom();
  const thumbsRef = useRef<HTMLDivElement>(null);

  // Keep the chosen thumbnail in view when the strip is wider than its space.
  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[index] as HTMLElement | undefined;
    if (strip && thumb) strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2 });
  }, [index]);

  const move = (direction: -1 | 1) => {
    onIndexChange((index + direction + photos.length) % photos.length);
  };

  return (
    <div className="product-gallery" ref={galleryRef}>
      <div
        ref={zoom.mainRef}
        className="product-main-image"
        onMouseMove={(event) => zoom.onMove(event, Boolean(photos[index]))}
        onMouseLeave={zoom.hide}
        onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const delta = event.changedTouches[0]?.clientX;
          if (delta !== undefined && Math.abs(delta - touchStart.current) > 45) move(delta < touchStart.current ? 1 : -1);
          touchStart.current = null;
        }}
      >
        <div className="product-main-image-motion">
          {photos[index] ? (
            <Image
              key={photos[index]}
              src={photos[index]}
              alt={productName}
              fill
              priority
              sizes="(min-width: 1000px) 50vw, 100vw"
              className="object-cover gallery-image-enter"
            />
          ) : null}
        </div>
        {photos.length > 1 && !isNewDesign ? (
          <>
            <button className="gallery-arrow gallery-arrow-left" type="button" aria-label="Previous image" onClick={() => move(-1)}>
              <ChevronLeft size={20} />
            </button>
            <button className="gallery-arrow gallery-arrow-right" type="button" aria-label="Next image" onClick={() => move(1)}>
              <ChevronRight size={20} />
            </button>
          </>
        ) : null}
        <button className="gallery-zoom" type="button" aria-label="Zoom image" onClick={onZoom}>
          <Maximize2 size={18} strokeWidth={1.5} />
        </button>
        {zoom.state ? (
          <span
            className="gallery-lens"
            aria-hidden="true"
            style={{ left: zoom.state.lensX, top: zoom.state.lensY, width: zoom.state.lensW, height: zoom.state.lensH }}
          />
        ) : null}
      </div>
      {/* Magnified view of the area under the lens, shown beside the photo.
          Rendered into <body> so nothing in the details column (buttons,
          chips, animated elements) can ever paint above it. */}
      {zoom.state && photos[index] ? createPortal(
        <div
          className="gallery-zoom-pane"
          aria-hidden="true"
          style={{ left: zoom.state.paneLeft, top: zoom.state.paneTop, width: zoom.state.paneW, height: zoom.state.paneH }}
        >
          <div
            className="gallery-zoom-pane-image"
            style={{
              width: zoom.state.boxW * zoom.state.scale,
              height: zoom.state.boxH * zoom.state.scale,
              transform: `translate3d(${-zoom.state.lensX * zoom.state.scale}px, ${-zoom.state.lensY * zoom.state.scale}px, 0)`,
            }}
          >
            <Image src={photos[index]} alt="" fill sizes="1600px" quality={90} className="object-cover" />
          </div>
        </div>,
        document.body,
      ) : null}
      {photos.length > 1 ? (
        <div className={isNewDesign ? styles.thumbStrip : "contents"}>
        {isNewDesign ? (
          <button type="button" className={styles.thumbArrow} aria-label="Previous image" onClick={() => move(-1)}>
            <ChevronLeft size={22} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : null}
        <div ref={thumbsRef} className="product-thumbnails" role="group" aria-label="Product images">
          {photos.map((photo, photoIndex) => (
            <button
              key={photo}
              type="button"
              aria-label={`Show image ${photoIndex + 1}`}
              aria-pressed={index === photoIndex}
              onClick={() => onIndexChange(photoIndex)}
              className={index === photoIndex ? "thumbnail-active" : ""}
            >
              <Image src={photo} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
        {isNewDesign ? (
          <button type="button" className={styles.thumbArrow} aria-label="Next image" onClick={() => move(1)}>
            <ChevronRight size={22} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : null}
        </div>
      ) : null}
      {photos.length > 1 ? (
        <div className="product-gallery-pagination" aria-label="Choose product image">
          {photos.map((photo, photoIndex) => (
            <button key={photo} type="button" aria-label={`Show image ${photoIndex + 1}`} aria-current={index === photoIndex ? "true" : undefined} onClick={() => onIndexChange(photoIndex)} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

type ZoomState = {
  lensX: number;
  lensY: number;
  lensW: number;
  lensH: number;
  boxW: number;
  boxH: number;
  scale: number;
  paneLeft: number;
  paneTop: number;
  paneW: number;
  paneH: number;
};

/** Fraction of the photo the lens covers; the side pane shows that area enlarged. */
const LENS = 0.42;
const PANE_GAP = 24;

/**
 * Hover magnifier for mouse users on wide screens: a lens follows the cursor
 * over the photo and a pane beside it (over the details column) shows the
 * area under the lens enlarged. Pane and lens share the photo's aspect, so
 * the enlarged image keeps the photo's object-cover crop exactly.
 */
function useHoverZoom() {
  const mainRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<ZoomState | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)");
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // The pane is fixed to the viewport, so drop it if the page scrolls under the cursor.
  useEffect(() => {
    if (!state) return;
    const hide = () => setState(null);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide);
      window.removeEventListener("resize", hide);
    };
  }, [state]);

  function onMove(event: MouseEvent<HTMLDivElement>, hasPhoto: boolean) {
    const el = mainRef.current;
    if (!enabled || !hasPhoto || !el) return;
    // Arrows and the zoom button keep their normal cursor and hide the lens.
    if ((event.target as HTMLElement).closest("button")) {
      setState(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const lensW = r.width * LENS;
    const lensH = r.height * LENS;
    const lensX = Math.min(Math.max(event.clientX - r.left - lensW / 2, 0), r.width - lensW);
    const lensY = Math.min(Math.max(event.clientY - r.top - lensH / 2, 0), r.height - lensH);
    const paneLeft = r.right + PANE_GAP;
    const room = window.innerWidth - paneLeft - PANE_GAP;
    const paneW = Math.min(r.width, room);
    if (paneW < 200) {
      setState(null);
      return;
    }
    const paneH = paneW * (r.height / r.width);
    setState({
      lensX, lensY, lensW, lensH,
      boxW: r.width, boxH: r.height,
      scale: paneW / lensW,
      paneLeft, paneTop: r.top, paneW, paneH,
    });
  }

  return { mainRef, state, onMove, hide: () => setState(null) };
}
