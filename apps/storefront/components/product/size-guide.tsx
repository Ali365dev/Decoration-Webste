"use client";

import type { ProductDto, ProductVariantDto } from "@dec-walls/types";
import { getProductType, type ProductTypeKey } from "@dec-walls/domain/catalog/product-types";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { convert, formatDimensions, parseDimensions, type Dimensions, type Unit } from "@/lib/dimensions";
import { isNewDesign } from "@/lib/landing-design";
import { hasMeasurements } from "@/lib/product-facts";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";
import { splitSizeTitle } from "./product-options";
import styles from "./size-guide.module.css";

/**
 * A side drawer with a size guide that fits what the product is: a to-scale wall view for art,
 * clocks and mirrors, mattress sizes for bedding, and how to measure for furniture and décor.
 * It opens with the customer's selected size and shows inches or centimetres.
 */
export function SizeGuide({
  open,
  onClose,
  product,
  variants,
  variant,
}: {
  open: boolean;
  onClose: () => void;
  product: ProductDto;
  variants: ProductVariantDto[];
  variant: ProductVariantDto | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [unit, setUnit] = useState<Unit>("in");
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const type = getProductType(product.productType);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
      returnFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className={styles.root}>
          <motion.div
            className={styles.backdrop}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <motion.aside
            className={styles.panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="size-guide-title"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className={styles.header}>
              <div>
                <p className={styles.eyebrow}>{type.label}</p>
                <h2 id="size-guide-title" className={styles.title}>Size guide</h2>
              </div>
              <button ref={closeRef} type="button" className={styles.close} aria-label="Close size guide" onClick={onClose}>
                <X size={20} strokeWidth={1.5} />
              </button>
            </header>

            <div className={styles.body}>
              <div className={styles.unitRow}>
                <p className={styles.productName}>{product.name}</p>
                <div className={styles.unitToggle} role="group" aria-label="Units">
                  {(["in", "cm"] as const).map((u) => (
                    <button key={u} type="button" aria-pressed={unit === u} className={unit === u ? styles.unitActive : ""} onClick={() => setUnit(u)}>
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <GuideContent typeKey={type.key} product={product} variants={variants} variant={variant} unit={unit} />

              <p className={styles.help}>
                Not sure which size to pick?{" "}
                <a href={`mailto:hello@decwalls.pk?subject=${encodeURIComponent(`Size question: ${product.name}`)}`}>Ask us</a>{" "}
                and send a photo of your space.
              </p>
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

type SizeRow = { key: string; name: string; dims: Dimensions | null; raw: string; selected: boolean };

function productSizes(variants: ProductVariantDto[], variant: ProductVariantDto | null): SizeRow[] {
  if (variants.length <= 1) return [];
  return variants.map((v) => ({
    key: v.id,
    name: splitSizeTitle(v.title).name,
    dims: parseDimensions(v.title),
    raw: v.title,
    selected: v.id === variant?.id,
  }));
}

// Spec fields that hold a measurement, shown under "This product" as the owner wrote them.
const MEASURE_SPECS = ["dimensions", "diameter", "pieceSizes", "thickness", "cordLength"];

function GuideContent({ typeKey, product, variants, variant, unit }: {
  typeKey: ProductTypeKey;
  product: ProductDto;
  variants: ProductVariantDto[];
  variant: ProductVariantDto | null;
  unit: Unit;
}) {
  const sizes = productSizes(variants, variant);
  const type = getProductType(typeKey);
  const specRows = type.specs
    .filter((f) => MEASURE_SPECS.includes(f.key) && product.specs?.[f.key])
    .map((f) => ({ label: f.label, value: product.specs![f.key] }));
  const circle = typeKey === "wall_clock";
  const askForSize = isNewDesign && !hasMeasurements(product)
    ? whatsappLink(WHATSAPP_NUMBER, `Hello, what are the exact measurements of ${product.name}?`)
    : null;

  return (
    <>
      {askForSize ? (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>This product</h3>
          <p className={styles.lead}>
            The exact size is not listed yet.{" "}
            <a href={askForSize} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>Ask for measurements on WhatsApp</a>
            . The guide below is general advice.
          </p>
        </section>
      ) : null}
      {sizes.length || specRows.length ? (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>This product</h3>
          <table className={styles.table}>
            <tbody>
              {sizes.map((s) => (
                <tr key={s.key} className={s.selected ? styles.rowSelected : undefined}>
                  <th scope="row">{s.name}{s.selected ? <span className={styles.selectedTag}>Selected</span> : null}</th>
                  <td className={styles.nowrap}>{s.dims ? formatDimensions(s.dims, unit, { circle }) : s.raw}</td>
                </tr>
              ))}
              {specRows.map((r) => (
                <tr key={r.label}><th scope="row">{r.label}</th><td>{r.value}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {typeKey === "wall_art" ? <WallArtGuide sizes={sizes} unit={unit} /> : null}
      {typeKey === "wall_clock" ? <ClockGuide sizes={sizes} unit={unit} /> : null}
      {typeKey === "mirror" ? <MirrorGuide sizes={sizes} unit={unit} specs={product.specs} /> : null}
      {typeKey === "bedding" ? <BeddingGuide unit={unit} /> : null}
      {typeKey === "furniture" ? <FurnitureGuide unit={unit} /> : null}
      {typeKey === "lighting" ? <Tips unit={unit} items={LIGHTING_TIPS} /> : null}
      {typeKey === "decor" ? <Tips unit={unit} items={DECOR_TIPS} /> : null}
    </>
  );
}

// ── Wall view drawn to scale ─────────────────────────────────────────────────

type Furniture = { name: string; w: number; h: number; kind: "sofa" | "console" };
const SOFA: Furniture = { name: "3-seat sofa", w: 84, h: 32, kind: "sofa" };
const CONSOLE: Furniture = { name: "Console table", w: 48, h: 30, kind: "console" };

function useSizePick(sizes: SizeRow[], fallback: { name: string; dims: Dimensions }[]) {
  const options = useMemo(() => {
    const own = sizes.filter((s) => s.dims).map((s) => ({ key: s.key, name: s.name, dims: s.dims!, selected: s.selected }));
    return own.length ? own : fallback.map((f, i) => ({ key: f.name, name: f.name, dims: f.dims, selected: i === Math.floor(fallback.length / 2) }));
  }, [sizes, fallback]);
  const [pick, setPick] = useState(() => options.find((o) => o.selected)?.key ?? options[0]?.key);
  const current = options.find((o) => o.key === pick) ?? options[0];
  return { options, current, setPick, own: sizes.some((s) => s.dims) };
}

function WallScene({ piece, furniture, unit, circle }: { piece: Dimensions; furniture: Furniture; unit: Unit; circle?: boolean }) {
  const p = convert(piece, "in");
  const gap = 8;
  const sceneW = Math.max(150, p.w + 40, furniture.w + 40);
  const sceneH = Math.max(100, furniture.h + gap + p.h + 14);
  const floor = sceneH;
  const fx = (sceneW - furniture.w) / 2;
  const fy = floor - furniture.h;
  const px = (sceneW - p.w) / 2;
  const py = fy - gap - p.h;
  const furnitureLabel = formatDimensions({ w: furniture.w, h: furniture.h, unit: "in" }, unit).split(" × ")[0];
  return (
    <figure className={styles.scene}>
      <svg viewBox={`0 0 ${sceneW} ${sceneH + 2}`} role="img" aria-label={`${formatDimensions(piece, unit, { circle })} shown above a ${furniture.name.toLowerCase()} ${furnitureLabel} ${unit} wide`}>
        <rect x="0" y="0" width={sceneW} height={sceneH} fill="#f3f0eb" />
        <line x1="0" x2={sceneW} y1={floor} y2={floor} stroke="#cfc8be" strokeWidth="0.6" />
        {furniture.kind === "sofa" ? (
          <g fill="#d9d2c7" stroke="#bfb6a9" strokeWidth="0.4">
            <rect x={fx} y={fy} width={furniture.w} height={furniture.h - 4} rx="3" />
            <rect x={fx - 3} y={fy + 12} width="9" height={furniture.h - 16} rx="3" />
            <rect x={fx + furniture.w - 6} y={fy + 12} width="9" height={furniture.h - 16} rx="3" />
            <rect x={fx + 6} y={fy + 15} width={furniture.w - 12} height="9" rx="2" fill="#e4ded4" />
            <rect x={fx + 4} y={floor - 4} width="2" height="4" fill="#9c9285" stroke="none" />
            <rect x={fx + furniture.w - 6} y={floor - 4} width="2" height="4" fill="#9c9285" stroke="none" />
          </g>
        ) : (
          <g fill="#cdbfa9" stroke="#b3a48d" strokeWidth="0.4">
            <rect x={fx} y={fy} width={furniture.w} height="3" rx="0.8" />
            <rect x={fx + 2} y={fy + 3} width="2" height={furniture.h - 3} />
            <rect x={fx + furniture.w - 4} y={fy + 3} width="2" height={furniture.h - 3} />
            <rect x={fx + 4} y={fy + 16} width={furniture.w - 8} height="1.6" />
          </g>
        )}
        {circle ? (
          <motion.circle
            key={`${p.w}`}
            cx={sceneW / 2} cy={py + p.h / 2} r={p.w / 2}
            fill="#fff" stroke="#111" strokeWidth="1.2"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
          />
        ) : (
          <motion.rect
            key={`${p.w}x${p.h}`}
            x={px} y={py} width={p.w} height={p.h}
            fill="#fff" stroke="#111" strokeWidth="1.2"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
          />
        )}
        {/* width marker */}
        <g stroke="#f05e2d" strokeWidth="0.5">
          <line x1={px} x2={px + p.w} y1={py - 4} y2={py - 4} />
          <line x1={px} x2={px} y1={py - 6} y2={py - 2} />
          <line x1={px + p.w} x2={px + p.w} y1={py - 6} y2={py - 2} />
        </g>
      </svg>
      <figcaption className={styles.sceneCaption}>
        <strong>{formatDimensions(piece, unit, { circle })}</strong> above a {furniture.name.toLowerCase()} about {furnitureLabel} {unit} wide
      </figcaption>
    </figure>
  );
}

function SizeTabs({ options, current, onPick, label }: {
  options: { key: string; name: string }[];
  current: { key: string } | undefined;
  onPick: (key: string) => void;
  label: string;
}) {
  if (options.length < 2) return null;
  return (
    <div className={styles.sizeTabs} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={current?.key === o.key} className={current?.key === o.key ? styles.sizeTabActive : ""} onClick={() => onPick(o.key)}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

const ART_SIZES: { name: string; dims: Dimensions; use: string; paper?: boolean }[] = [
  { name: "A4", dims: { w: 21, h: 29.7, unit: "cm" }, use: "Desk, shelf or a small gallery wall", paper: true },
  { name: "A3", dims: { w: 29.7, h: 42, unit: "cm" }, use: "Gallery walls and narrow spaces", paper: true },
  { name: "12 × 16 in", dims: { w: 12, h: 16, unit: "in" }, use: "Gallery walls, hallways" },
  { name: "16 × 20 in", dims: { w: 16, h: 20, unit: "in" }, use: "Above a side table or in pairs" },
  { name: "18 × 24 in", dims: { w: 18, h: 24, unit: "in" }, use: "Bedroom walls, as a pair above a bed" },
  { name: "24 × 36 in", dims: { w: 24, h: 36, unit: "in" }, use: "Above a sofa, bed or console" },
  { name: "30 × 40 in", dims: { w: 30, h: 40, unit: "in" }, use: "A single statement piece on a large wall" },
];

function WallArtGuide({ sizes, unit }: { sizes: SizeRow[]; unit: Unit }) {
  const { options, current, setPick, own } = useSizePick(sizes, ART_SIZES);
  return (
    <>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>See it on your wall</h3>
        <p className={styles.lead}>{own ? "Each size drawn to scale above a standard sofa." : "Common print sizes drawn to scale above a standard sofa."}</p>
        <SizeTabs options={options} current={current} onPick={setPick} label="Size to preview" />
        {current ? <WallScene piece={current.dims} furniture={SOFA} unit={unit} /> : null}
      </section>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Common print sizes</h3>
        <table className={styles.table}>
          <thead><tr><th scope="col">Size</th><th scope="col">Works well</th></tr></thead>
          <tbody>
            {ART_SIZES.map((s) => (
              <tr key={s.name}>
                <th scope="row" className={styles.nowrap}>
                  {s.paper ? <>{s.name} <span className={styles.muted}>{formatDimensions(s.dims, unit)}</span></> : formatDimensions(s.dims, unit)}
                </th>
                <td className={styles.muted}>{s.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Tips unit={unit} items={ART_TIPS} />
    </>
  );
}

const CLOCK_SIZES = [12, 18, 24, 30].map((d) => ({ name: `${d} in`, dims: { w: d, h: d, unit: "in" as const } }));

function ClockGuide({ sizes, unit }: { sizes: SizeRow[]; unit: Unit }) {
  const { options, current, setPick } = useSizePick(sizes, CLOCK_SIZES);
  return (
    <>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>See it on your wall</h3>
        <p className={styles.lead}>Clock diameters drawn to scale above a console table.</p>
        <SizeTabs options={options} current={current} onPick={setPick} label="Clock size to preview" />
        {current ? <WallScene piece={current.dims} furniture={CONSOLE} unit={unit} circle /> : null}
      </section>
      <Tips unit={unit} items={CLOCK_TIPS} />
    </>
  );
}

const MIRROR_SIZES = [
  { name: "24 × 36 in", dims: { w: 24, h: 36, unit: "in" as const } },
  { name: "30 × 40 in", dims: { w: 30, h: 40, unit: "in" as const } },
  { name: "36 × 48 in", dims: { w: 36, h: 48, unit: "in" as const } },
];

function MirrorGuide({ sizes, unit, specs }: { sizes: SizeRow[]; unit: Unit; specs?: Record<string, string> }) {
  const fromSpec = parseDimensions(specs?.dimensions);
  const withSpec = sizes.length ? sizes : fromSpec ? [{ key: "spec", name: "This mirror", dims: fromSpec, raw: "", selected: true }] : [];
  const { options, current, setPick } = useSizePick(withSpec, MIRROR_SIZES);
  return (
    <>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>See it on your wall</h3>
        <p className={styles.lead}>Drawn to scale above a console table.</p>
        <SizeTabs options={options} current={current} onPick={setPick} label="Mirror size to preview" />
        {current ? <WallScene piece={current.dims} furniture={CONSOLE} unit={unit} /> : null}
      </section>
      <Tips unit={unit} items={MIRROR_TIPS} />
    </>
  );
}

// ── Bedding ──────────────────────────────────────────────────────────────────

const MATTRESSES: { name: string; mattress: Dimensions; sheet: Dimensions }[] = [
  { name: "Single", mattress: { w: 42, h: 78, unit: "in" }, sheet: { w: 60, h: 90, unit: "in" } },
  { name: "Double", mattress: { w: 54, h: 78, unit: "in" }, sheet: { w: 90, h: 100, unit: "in" } },
  { name: "Queen", mattress: { w: 60, h: 78, unit: "in" }, sheet: { w: 90, h: 100, unit: "in" } },
  { name: "King", mattress: { w: 72, h: 78, unit: "in" }, sheet: { w: 108, h: 108, unit: "in" } },
];

function BeddingGuide({ unit }: { unit: Unit }) {
  return (
    <>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>How to measure your bed</h3>
        <div className={styles.measureRow}>
          <svg viewBox="0 0 120 96" className={styles.diagram} role="img" aria-label="Mattress with width, length and depth marked">
            <path d="M20 30 L76 18 L108 34 L52 48 Z" fill="#f3f0eb" stroke="#111" strokeWidth="1" />
            <path d="M20 30 L20 42 L52 60 L52 48 Z" fill="#e4ded4" stroke="#111" strokeWidth="1" />
            <path d="M52 48 L52 60 L108 46 L108 34 Z" fill="#ebe6de" stroke="#111" strokeWidth="1" />
            <text x="40" y="20" className={styles.diagramLabel}>A</text>
            <text x="94" y="24" className={styles.diagramLabel}>B</text>
            <text x="12" y="40" className={styles.diagramLabel}>C</text>
          </svg>
          <ol className={styles.steps}>
            <li><strong>A · Width</strong> from side to side across the top</li>
            <li><strong>B · Length</strong> from head to foot</li>
            <li><strong>C · Depth</strong> the mattress height, which matters for fitted sheets</li>
          </ol>
        </div>
      </section>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Common mattress sizes</h3>
        <table className={styles.table}>
          <thead><tr><th scope="col">Bed</th><th scope="col">Mattress</th><th scope="col">Flat sheet</th></tr></thead>
          <tbody>
            {MATTRESSES.map((m) => (
              <tr key={m.name}><th scope="row">{m.name}</th><td className={styles.nowrap}>{formatDimensions(m.mattress, unit)}</td><td className={styles.nowrap}>{formatDimensions(m.sheet, unit)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className={styles.note}>Mattress sizes vary between makers, so measure yours and compare it with this product&apos;s sizes above.</p>
      </section>
      <Tips unit={unit} items={BEDDING_TIPS} />
    </>
  );
}

// ── Furniture ────────────────────────────────────────────────────────────────

function FurnitureGuide({ unit }: { unit: Unit }) {
  return (
    <>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>How to read the dimensions</h3>
        <div className={styles.measureRow}>
          <svg viewBox="0 0 120 96" className={styles.diagram} role="img" aria-label="Box with width, depth and height marked">
            <path d="M18 38 L70 26 L102 38 L50 50 Z" fill="#f3f0eb" stroke="#111" strokeWidth="1" />
            <path d="M18 38 L18 74 L50 86 L50 50 Z" fill="#e4ded4" stroke="#111" strokeWidth="1" />
            <path d="M50 50 L50 86 L102 74 L102 38 Z" fill="#ebe6de" stroke="#111" strokeWidth="1" />
            <text x="76" y="88" className={styles.diagramLabel}>W</text>
            <text x="26" y="88" className={styles.diagramLabel}>D</text>
            <text x="8" y="58" className={styles.diagramLabel}>H</text>
          </svg>
          <ol className={styles.steps}>
            <li><strong>W · Width</strong> from side to side</li>
            <li><strong>D · Depth</strong> from front to back</li>
            <li><strong>H · Height</strong> from the floor to the top</li>
          </ol>
        </div>
      </section>
      <Tips unit={unit} items={FURNITURE_TIPS} />
    </>
  );
}

// ── Tips ─────────────────────────────────────────────────────────────────────

// A tip is plain text, or a function that writes its measurements in the chosen unit.
type Tip = string | ((unit: Unit) => string);
const len = (inches: number | [number, number], unit: Unit) => {
  const [a, b] = Array.isArray(inches) ? inches : [inches, inches];
  const f = unit === "cm" ? 2.54 : 1;
  const r = (n: number) => Math.round(n * f / (unit === "cm" ? 5 : 1)) * (unit === "cm" ? 5 : 1);
  return a === b ? `${r(a)} ${unit}` : `${r(a)}–${r(b)} ${unit}`;
};

const ART_TIPS: Tip[] = [
  "Choose art about two thirds the width of the furniture below it",
  (u) => `Hang it with its centre ${len([57, 60], u)} from the floor`,
  (u) => `Leave ${len([6, 10], u)} between the top of the furniture and the frame`,
  (u) => `On a gallery wall keep ${len([2, 3], u)} between frames`,
];
const CLOCK_TIPS: Tip[] = [
  "On an empty wall, choose a clock about a third of the wall's width",
  (u) => `Above furniture, leave ${len([8, 12], u)} between the furniture and the clock`,
  (u) => `Hang it with its centre about ${len(60, u)} from the floor`,
];
const MIRROR_TIPS: Tip[] = [
  "Above a console or basin, choose a mirror two thirds to three quarters of its width",
  (u) => `Hang it so its centre sits at eye level, ${len([57, 65], u)} from the floor`,
  (u) => `A full-length mirror should be at least ${len(48, u)} tall`,
];
const BEDDING_TIPS: Tip[] = [
  (u) => `A flat sheet should be the mattress width plus twice its depth plus about ${len(20, u)} to tuck in`,
  "For a fitted sheet, check the pocket depth is deeper than your mattress",
  "Cotton can shrink slightly in the first wash, so wash cold",
];
const FURNITURE_TIPS: Tip[] = [
  "Measure the floor space, and the doors, stairs and lifts on the way in",
  (u) => `Leave ${len([30, 36], u)} for walkways around the piece`,
  (u) => `A coffee table sits best ${len([16, 18], u)} from the sofa`,
];
const LIGHTING_TIPS: Tip[] = [
  (u) => `Hang a pendant over a dining table ${len([30, 36], u)} above the table top`,
  "A table lamp's shade should sit around eye level when you are seated",
  "Check the cord reaches the nearest socket",
];
const DECOR_TIPS: Tip[] = [
  "Measure the shelf or surface, including the height up to the shelf above",
  "Leave some space around the piece so it does not look crowded",
  "Group small pieces in odd numbers and vary their heights",
];

function Tips({ unit, items }: { unit: Unit; items: Tip[] }) {
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>Tips</h3>
      <ul className={styles.tips}>
        {items.map((t, i) => <li key={i}>{typeof t === "string" ? t : t(unit)}</li>)}
      </ul>
    </section>
  );
}
