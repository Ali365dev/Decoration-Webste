import type { ProductDto } from "@dec-walls/types";
import { getProductType } from "@dec-walls/domain/catalog/product-types";
import styles from "./product-detail.module.css";

/** The product's details as a label/value list, using its type's spec labels. Renders nothing when empty. */
export function ProductSpecs({ product, sku }: { product: ProductDto; sku?: string }) {
  const type = getProductType(product.productType);
  const specs = product.specs ?? {};
  const rows = type.specs
    .map((field) => ({ label: field.label, value: specs[field.key]?.trim() }))
    .filter((row): row is { label: string; value: string } => Boolean(row.value));

  const hasMaterial = type.specs.some((f) => f.key === "material" && specs.material?.trim());
  if (!hasMaterial && product.material?.trim()) rows.unshift({ label: "Material", value: product.material.trim() });
  if (product.color?.trim()) rows.push({ label: "Colour", value: product.color.trim() });
  if (sku) rows.push({ label: "Product code", value: sku });

  if (!rows.length) return null;

  return (
    <section className={styles.specs} aria-label="Details">
      <h2 className={styles.specsTitle}>Details</h2>
      <dl className={styles.specsList}>
        {rows.map((row) => (
          <div key={row.label} className={styles.specsRow}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
