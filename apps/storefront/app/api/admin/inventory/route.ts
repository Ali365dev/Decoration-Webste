import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { productVariants, products } from "@dec-walls/db/schema";
import { asc, eq, ilike, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { guardAdmin } from "../_guard";
import { mapVariantRow } from "../_mappers";

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const lowStock = searchParams.get("lowStock") === "true";
  const lowStockThreshold = 5;

  const rows = await db
    .select({
      id: productVariants.id,
      productId: productVariants.productId,
      sku: productVariants.sku,
      inventoryQuantity: productVariants.inventoryQuantity,
      price: productVariants.priceAmount,
      productName: products.name,
      productSlug: products.slug,
      productStatus: products.status,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(
      lowStock
        ? lte(productVariants.inventoryQuantity, lowStockThreshold)
        : q
          ? ilike(products.name, `%${q}%`)
          : undefined,
    )
    .orderBy(asc(productVariants.inventoryQuantity))
    .limit(500);

  const summary = {
    total: rows.length,
    lowStock: rows.filter((r) => r.inventoryQuantity <= lowStockThreshold).length,
    outOfStock: rows.filter((r) => r.inventoryQuantity === 0).length,
    totalUnits: rows.reduce((s, r) => s + r.inventoryQuantity, 0),
  };

  return NextResponse.json({
    data: rows.map(mapVariantRow),
    summary,
    total: rows.length,
  });
}

const count = z.number().int().max(1_000_000);

/** `quantity` sets the stock of one size; `add` puts units on top of whatever it is now. */
const stockInput = z.union([
  z.object({ variantId: z.string().uuid(), quantity: count.min(0) }).strict(),
  z.object({ variantId: z.string().uuid(), add: count.min(1) }).strict(),
]);

export async function PUT(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const parsed = stockInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Stock must be a whole number, 0 or more" }, { status: 400 });
  }
  const input = parsed.data;

  const [updated] = await db
    .update(productVariants)
    .set({ inventoryQuantity: "add" in input ? sql`${productVariants.inventoryQuantity} + ${input.add}` : input.quantity })
    .where(eq(productVariants.id, input.variantId))
    .returning({ id: productVariants.id, inventoryQuantity: productVariants.inventoryQuantity });

  if (!updated) return NextResponse.json({ error: "Variant not found" }, { status: 404 });

  return NextResponse.json({ data: updated });
}
