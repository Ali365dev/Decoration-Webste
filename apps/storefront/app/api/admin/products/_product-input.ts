import { z } from "zod/v4";
import { PRODUCT_TYPE_KEYS } from "@dec-walls/domain/catalog/product-types";

export class InputError extends Error {
  status = 400;
}

export class ConflictError extends Error {
  status = 409;
}

const money = z.coerce.number().positive();
const count = z.coerce.number().int().min(0);
const optionalText = z
  .string()
  .nullish()
  .transform((v) => (v && v.trim() ? v.trim() : null));

const addonGroupSchema = z.object({
  group: z.string().trim().min(1).max(40),
  required: z.boolean().default(true),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        prices: z.record(z.string().trim().min(1), z.coerce.number().min(0)).default({}),
      }),
    )
    .min(1)
    .max(20),
});

// Attributes are optional so a form that does not know about them leaves them as they are.
const attributeFields = {
  productType: z.enum(PRODUCT_TYPE_KEYS as [string, ...string[]]).nullish(),
  optionLabel: optionalText.optional(),
  specs: z
    .record(z.string(), z.string().max(400))
    .optional()
    .transform((specs) => {
      if (!specs) return undefined;
      const out: Record<string, string> = {};
      for (const [key, value] of Object.entries(specs)) if (value.trim()) out[key] = value.trim();
      return out;
    }),
  addons: z.array(addonGroupSchema).max(2).optional(),
  isNew: z.boolean().optional(),
};

const productObjectSchema = z.object({
  name: z.string().trim().min(3),
  slug: z.string().trim().min(1).optional(),
  description: optionalText,
  status: z.enum(["draft", "published", "scheduled", "archived"]).default("draft"),
  priceAmount: money,
  compareAtAmount: z.coerce
    .number()
    .min(0)
    .nullish()
    .transform((v) => (v ? v : null)),
  material: optionalText,
  sku: z.string().trim().min(1),
  stock: count,
  categoryId: z.uuid().nullish().transform((v) => v ?? null),
  collectionIds: z.array(z.uuid()).default([]),
  variants: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        priceAmount: money,
        inventoryQuantity: count,
        sku: z.string().trim().min(1).optional(),
      }),
    )
    .default([]),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        publicId: z.string().nullish().transform((v) => v ?? null),
        isPrimary: z.boolean().default(false),
      }),
    )
    .default([]),
  ...attributeFields,
});

// A frame price is keyed by a size (variant title); a key that is not one of the product's sizes
// would never be offered, so it is refused rather than saved silently.
export const productInputSchema = productObjectSchema.superRefine((input, ctx) => {
  if (input.compareAtAmount !== null && input.compareAtAmount <= input.priceAmount) {
    ctx.addIssue({ code: "custom", path: ["compareAtAmount"], message: "The price before sale must be higher than the price" });
  }
  if (!input.addons?.length) return;
  const sizes = new Set((input.variants.length ? input.variants.map((v) => v.title) : ["Default"]).map((t) => t.trim().toLowerCase()));
  input.addons.forEach((group, g) =>
    group.options.forEach((option, o) => {
      for (const key of Object.keys(option.prices)) {
        if (!sizes.has(key.trim().toLowerCase())) {
          ctx.addIssue({
            code: "custom",
            path: ["addons", g, "options", o, "prices", key],
            message: `"${option.label}" has a price for "${key}", which is not one of this product's sizes`,
          });
        }
      }
    }),
  );
});

export type ProductInput = z.output<typeof productInputSchema>;

export interface VariantRow {
  sku: string;
  title: string;
  priceAmount: string;
  inventoryQuantity: number;
  isDefault: boolean;
  sortOrder: number;
  isActive: true;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function nextFreeSlug(base: string, taken: string[]): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

export function buildVariantRows(input: ProductInput): VariantRow[] {
  const rows: VariantRow[] = input.variants.length
    ? input.variants.map((v, i) => ({
        sku: v.sku ?? `${input.sku}-${slugify(v.title)}`,
        title: v.title,
        priceAmount: String(v.priceAmount),
        inventoryQuantity: v.inventoryQuantity,
        isDefault: i === 0,
        sortOrder: i,
        isActive: true,
      }))
    : [
        {
          sku: input.sku,
          title: "Default",
          priceAmount: String(input.priceAmount),
          inventoryQuantity: input.stock,
          isDefault: true,
          sortOrder: 0,
          isActive: true,
        },
      ];

  const seen = new Set<string>();
  for (const r of rows) {
    if (seen.has(r.sku)) throw new InputError("Two sizes have the same SKU");
    seen.add(r.sku);
  }
  return rows;
}

/**
 * A size's price before the sale. The form has one old price for the product: it belongs to sizes sold at
 * the product's own price. Other sizes keep the old price a percentage sale gave them, while it is still higher.
 */
export function variantOldPrice(input: ProductInput, row: Pick<VariantRow, "priceAmount">, saved: string | null): string | null {
  if (input.compareAtAmount === null) return null;
  const price = Number(row.priceAmount);
  if (price === input.priceAmount) return String(input.compareAtAmount);
  return saved !== null && Number(saved) > price ? saved : null;
}

export function planVariantChanges(
  existing: { id: string; sku: string }[],
  next: VariantRow[],
): { insert: VariantRow[]; update: { id: string; row: VariantRow }[]; deactivate: string[] } {
  const bySku = new Map(existing.map((e) => [e.sku, e.id]));
  const nextSkus = new Set(next.map((r) => r.sku));
  return {
    insert: next.filter((r) => !bySku.has(r.sku)),
    update: next.filter((r) => bySku.has(r.sku)).map((row) => ({ id: bySku.get(row.sku)!, row })),
    deactivate: existing.filter((e) => !nextSkus.has(e.sku)).map((e) => e.id),
  };
}
