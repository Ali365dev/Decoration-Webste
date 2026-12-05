"use client";

import type { AddonGroupDto, ProductDto, ProductVariantDto } from "@dec-walls/types";
import { optionsForSize } from "@dec-walls/domain/catalog/addons";
import { formatRs } from "@/lib/money";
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

export function ProductOptions({
  product,
  variants,
  variant,
  onVariant,
  frame,
  onFrame,
}: {
  product: ProductDto;
  variants: ProductVariantDto[];
  variant: ProductVariantDto | null;
  onVariant: (variant: ProductVariantDto) => void;
  frame: string | null;
  onFrame: (label: string) => void;
}) {
  const group = frameGroup(product);
  const frames = group && variant ? optionsForSize(group, variant.title) : [];
  const optionLabel = product.optionLabel || "Size";

  if (!hasSizeChoice(variants) && frames.length === 0) return null;

  return (
    <div className="product-options">
      {hasSizeChoice(variants) ? (
        <fieldset className={`variant-option ${styles.optionSet}`}>
          <legend className="product-option-heading">
            <span>{optionLabel}</span>
            <span>{variant?.title}</span>
          </legend>
          <div className="variant-choices">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`variant-chip ${variant?.id === v.id ? "selected" : ""}`}
                aria-pressed={variant?.id === v.id}
                onClick={() => onVariant(v)}
              >
                {v.title}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {group && frames.length ? (
        <fieldset className={`variant-option ${styles.optionSet}`}>
          <legend className="product-option-heading">
            <span>{group.group}</span>
            <span>{frame}</span>
          </legend>
          <div className="variant-choices">
            {frames.map((f) => (
              <button
                key={f.label}
                type="button"
                className={`variant-chip ${frame === f.label ? "selected" : ""}`}
                aria-pressed={frame === f.label}
                onClick={() => onFrame(f.label)}
              >
                {f.label}
                <span className={styles.chipPrice}>{f.price > 0 ? `+${formatRs(f.price)}` : "Included"}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
