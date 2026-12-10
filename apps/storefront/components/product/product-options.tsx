"use client";

import type { AddonGroupDto, ProductDto, ProductVariantDto } from "@dec-walls/types";
import { optionsForSize } from "@dec-walls/domain/catalog/addons";
import { Ruler } from "lucide-react";
import { formatRs } from "@/lib/money";
import { parseDimensions } from "@/lib/dimensions";
import styles from "./product-detail.module.css";

/** Active variants in display order. A lone "Default" variant means there is no choice to make. */
export function activeVariants(product: ProductDto): ProductVariantDto[] {
  return (product.variants ?? []).filter((v) => v.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function hasSizeChoice(variants: ProductVariantDto[]): boolean {
  return variants.length > 1;
}

export function frameGroup(product: ProductDto): AddonGroupDto | null {
  return (product.addons ?? []).find((g) => g.group.toLowerCase() === "frame") ?? product.addons?.[0] ?? null;
}

/**
 * "SINGLE (60X90 IN.)" reads as name "Single" and detail "60 × 90 in", so the box can show the
 * name large and the measurement small. Titles that are only a size ("16x20 in") keep it as the name.
 */
export function splitSizeTitle(title: string): { name: string; detail: string | null } {
  const bracket = title.match(/^(.*?)\s*\((.+)\)\s*$/);
  if (bracket && bracket[1].trim()) {
    const name = bracket[1].trim();
    return { name: name === name.toUpperCase() ? name.charAt(0) + name.slice(1).toLowerCase() : name, detail: tidy(bracket[2]) };
  }
  return { name: tidy(title), detail: null };
}

function tidy(text: string) {
  return text.replace(/\s*[x×X]\s*/g, " × ").replace(/\bIN\.?$/i, "in").replace(/\bCM\b/i, "cm").trim();
}

// Frame colours drawn on the swatch; unknown names fall back to a neutral moulding.
const FRAME_COLOURS: [RegExp, string][] = [
  [/black/i, "#1c1b1a"],
  [/white/i, "#f4f2ee"],
  [/gold|brass/i, "#b8955a"],
  [/silver|chrome/i, "#b9bcbf"],
  [/walnut|dark wood|brown/i, "#5b3b26"],
  [/oak|natural|wood|pine/i, "#c79e6b"],
];

function frameColour(label: string): string | null {
  if (/no frame|without|none|unframed/i.test(label)) return null;
  return FRAME_COLOURS.find(([re]) => re.test(label))?.[1] ?? "#8a847c";
}

export function ProductOptions({
  product,
  variants,
  variant,
  onVariant,
  frame,
  onFrame,
  onSizeGuide,
}: {
  product: ProductDto;
  variants: ProductVariantDto[];
  variant: ProductVariantDto | null;
  onVariant: (variant: ProductVariantDto) => void;
  frame: string | null;
  onFrame: (label: string) => void;
  onSizeGuide: () => void;
}) {
  const group = frameGroup(product);
  const frames = group && variant ? optionsForSize(group, variant.title) : [];
  const optionLabel = product.optionLabel || "Size";
  const isWallArt = product.productType === "wall_art";
  // Show each size's price only when sizes cost different amounts.
  const pricesDiffer = new Set(variants.map((v) => v.price.amount)).size > 1;

  if (!hasSizeChoice(variants) && frames.length === 0) return null;

  return (
    <div className="product-options">
      {hasSizeChoice(variants) ? (
        <fieldset className={styles.optionSet}>
          <legend className={styles.optionLegend}>
            <span className={styles.optionName}>
              {optionLabel}: <strong>{variant ? splitSizeTitle(variant.title).name : ""}</strong>
            </span>
            <button type="button" className={styles.sizeGuideLink} onClick={onSizeGuide}>
              <Ruler size={15} strokeWidth={1.5} aria-hidden="true" /> Size guide
            </button>
          </legend>
          <div className={styles.choiceGrid}>
            {variants.map((v) => {
              const { name, detail } = splitSizeTitle(v.title);
              const dims = isWallArt ? parseDimensions(v.title) : null;
              const selected = variant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`${styles.choice} ${selected ? styles.choiceSelected : ""}`}
                  aria-pressed={selected}
                  onClick={() => onVariant(v)}
                >
                  {dims ? <SizeShape w={dims.w} h={dims.h} /> : null}
                  <span className={styles.choiceTitle}>{name}</span>
                  {detail ? <span className={styles.choiceMeta}>{detail}</span> : null}
                  {pricesDiffer ? <span className={styles.choicePrice}>{formatRs(v.price.amount)}</span> : null}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {group && frames.length ? (
        <fieldset className={styles.optionSet}>
          <legend className={styles.optionLegend}>
            <span className={styles.optionName}>
              {group.group}: <strong>{frame}</strong>
            </span>
          </legend>
          <div className={`${styles.choiceGrid} ${styles.frameGrid}`}>
            {frames.map((f) => {
              const selected = frame === f.label;
              const colour = frameColour(f.label);
              return (
                <button
                  key={f.label}
                  type="button"
                  className={`${styles.choice} ${styles.frameChoice} ${selected ? styles.choiceSelected : ""}`}
                  aria-pressed={selected}
                  onClick={() => onFrame(f.label)}
                >
                  <span
                    className={`${styles.frameSwatch} ${colour ? "" : styles.frameSwatchNone}`}
                    style={colour ? { borderColor: colour } : undefined}
                    aria-hidden="true"
                  />
                  <span className={styles.frameText}>
                    <span className={styles.choiceTitle}>{f.label}</span>
                    <span className={styles.choicePrice}>{f.price > 0 ? `+${formatRs(f.price)}` : "Included"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}

/** A small rectangle in the print's proportions, so portrait, landscape and square read at a glance. */
function SizeShape({ w, h }: { w: number; h: number }) {
  const max = 22;
  const scale = max / Math.max(w, h);
  return (
    <span className={styles.sizeShapeBox} aria-hidden="true">
      <span className={styles.sizeShape} style={{ width: Math.max(8, w * scale), height: Math.max(8, h * scale) }} />
    </span>
  );
}
