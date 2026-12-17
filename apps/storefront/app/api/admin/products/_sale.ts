import type { Database } from "@dec-walls/db/client";
import { collectionProducts, products, productVariants } from "@dec-walls/db/schema";
import { eq, gt, inArray, and, sql, type AnyColumn } from "drizzle-orm";
import { z } from "zod/v4";
import { NEW_LABEL } from "../../../../lib/product-tags";
import { InputError } from "./_product-input";

const target = {
  collectionId: z.uuid().optional(),
  productIds: z.array(z.uuid()).min(1).max(500).optional(),
};

export const tagActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("discount"), percent: z.coerce.number().int().min(1).max(90), ...target }),
  z.object({ action: z.literal("end-sale"), ...target }),
  z.object({ action: z.literal("new"), isNew: z.boolean(), ...target }),
]);

export type TagAction = z.output<typeof tagActionSchema>;

type Priced = { priceAmount: AnyColumn; compareAtAmount: AnyColumn };

/** The full price: the old price while on sale, else the price. So 20% after 10% is 20% off, not 28%. */
const fullPrice = (t: Priced) => sql`(case when ${t.compareAtAmount} > ${t.priceAmount} then ${t.compareAtAmount} else ${t.priceAmount} end)`;

/** Whole rupees, rounded down so the discount is never smaller than promised, and never free. */
const salePrice = (t: Priced, percent: number) => sql`greatest(1, floor(${fullPrice(t)} * (100 - ${percent}::int) / 100))`;

export const discountValues = (t: Priced, percent: number) => ({
  priceAmount: salePrice(t, percent),
  compareAtAmount: sql`(case when ${fullPrice(t)} > ${salePrice(t, percent)} then ${fullPrice(t)} end)`,
});

/** Applies one action to the chosen products. Returns how many products changed. */
export async function applyTagAction(db: Database, input: TagAction): Promise<number> {
  if (Boolean(input.collectionId) === Boolean(input.productIds)) throw new InputError("Choose a collection or some products");

  return db.transaction(async (tx) => {
    const ids = input.collectionId
      ? (
          await tx
            .select({ id: collectionProducts.productId })
            .from(collectionProducts)
            .where(eq(collectionProducts.collectionId, input.collectionId))
        ).map((r) => r.id)
      : input.productIds!;
    if (!ids.length) throw new InputError("This collection has no products");

    if (input.action === "new") {
      const rows = await tx
        .update(products)
        .set({ label: input.isNew ? NEW_LABEL : null, updatedAt: new Date() })
        .where(inArray(products.id, ids))
        .returning({ id: products.id });
      return rows.length;
    }

    if (input.action === "discount") {
      await tx.update(productVariants).set(discountValues(productVariants, input.percent)).where(inArray(productVariants.productId, ids));
      const rows = await tx
        .update(products)
        .set({ ...discountValues(products, input.percent), updatedAt: new Date() })
        .where(inArray(products.id, ids))
        .returning({ id: products.id });
      return rows.length;
    }

    await tx
      .update(productVariants)
      .set({ priceAmount: sql`${productVariants.compareAtAmount}`, compareAtAmount: null })
      .where(and(inArray(productVariants.productId, ids), gt(productVariants.compareAtAmount, productVariants.priceAmount)));
    const rows = await tx
      .update(products)
      .set({ priceAmount: sql`${products.compareAtAmount}`, compareAtAmount: null, updatedAt: new Date() })
      .where(and(inArray(products.id, ids), gt(products.compareAtAmount, products.priceAmount)))
      .returning({ id: products.id });
    return rows.length;
  });
}
