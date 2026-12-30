"use client";

import type { AddonGroupDto, ProductDto, ProductVariantDto } from "@dec-walls/types";
import { optionsForSize } from "@dec-walls/domain/catalog/addons";
import { ChevronDown, Ruler } from "lucide-react";
import { useId } from "react";
import { formatRs } from "@/lib/money";
import { parseDimensions } from "@/lib/dimensions";
import styles from "./product-detail.module.css";
import { frameGroup } from "@/lib/variants";
import { isNewDesign } from "@/lib/landing-design";

export function hasSizeChoice(variants: ProductVariantDto[]): boolean {
  return variants.length > 1;
}

export { splitSizeTitle } from "@/lib/size-title";
import { sizeLabel, splitSizeTitle } from "@/lib/size-title";
import { splitFraming } from "@/lib/framing";
import { sizeInName } from "@/lib/product-facts";

const WALL_ART_COLLECTION = "canvas-and-wall-art";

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

  if (isNewDesign) {
    const wallArt = isWallArt || Boolean(product.collectionSlugs?.includes(WALL_ART_COLLECTION));
    const sized = hasSizeChoice(variants) && variant;
    const framing = frames.length ? splitFraming(frames.map((f) => f.label), frame) : null;
    if (!sized && !framing && !wallArt) return null;
    return (
      <div className="product-options">
        {sized ? (
          <OptionSelect
            name={optionLabel}
            value={variant.id}
            options={variants.map((v) => ({ value: v.id, text: sizeLabel(v.title) }))}
            onChange={(id) => {
              const next = variants.find((v) => v.id === id);
              if (next) onVariant(next);
            }}
          />
        ) : wallArt ? (
          <OptionSelect name={optionLabel} options={only(sizeInName(product.name) ?? "Standard")} />
        ) : null}
        {framing ? (
          <>
            <OptionSelect
              name="Framing"
              value={framing.framing}
              options={framing.framings.map((text) => ({ value: text, text }))}
              onChange={(next) => {
                const label = framing.labelFor(next);
                if (label) onFrame(label);
              }}
            />
            <OptionSelect
              name="Frame color"
              value={frame ?? ""}
              options={framing.colours.map(({ name, label }) => ({ value: label, text: name }))}
              onChange={onFrame}
            />
          </>
        ) : wallArt ? (
          <>
            <OptionSelect name="Framing" options={only("As shown")} />
            <OptionSelect name="Frame color" options={only("As shown")} />
          </>
        ) : null}
      </div>
    );
  }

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
          {/* One row per size, its measurements and price on the same line, like a price list. */}
          <div className={styles.sizeList}>
            {variants.map((v) => {
              const { name, detail } = splitSizeTitle(v.title);
              const dims = isWallArt ? parseDimensions(v.title) : null;
              const selected = variant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`${styles.sizeRow} ${selected ? styles.sizeRowSelected : ""}`}
                  aria-pressed={selected}
                  onClick={() => onVariant(v)}
                >
                  <span className={styles.sizeRadio} aria-hidden="true" />
                  {dims ? <SizeShape w={dims.w} h={dims.h} /> : null}
                  <span className={styles.sizeText}>
                    <span className={styles.choiceTitle}>{name}</span>
                    {detail ? <span className={styles.choiceMeta}>{detail}</span> : null}
                  </span>
                  {pricesDiffer ? <span className={styles.sizePrice}>{formatRs(v.price.amount)}</span> : null}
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

/** A dropdown with a single entry, for pieces sold one way. */
const only = (text: string) => [{ value: text, text }];

/** One option as a dropdown, with the current choice repeated in its label. */
function OptionSelect({ name, value, options, onChange }: {
  name: string;
  /** Defaults to the first option. */
  value?: string;
  options: { value: string; text: string }[];
  onChange?: (value: string) => void;
}) {
  const id = useId();
  const current = options.find((option) => option.value === value) ?? options[0];
  return (
    <div className={styles.optionSelect}>
      <label htmlFor={id}><strong>{name}:</strong> {current?.text}</label>
      <div className={styles.selectBox}>
        <select id={id} value={current?.value} onChange={(event) => onChange?.(event.target.value)}>
          {options.map((option) => <option key={option.value} value={option.value}>{option.text}</option>)}
        </select>
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
      </div>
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
