import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { collections, collectionProducts, products } from "@dec-walls/db/schema";
import { eq, inArray, sql } from "drizzle-orm";
import { NEW_LABEL } from "@/lib/product-tags";
import { guardAdmin } from "../_guard";
import { errorResponse } from "../_respond";
import { collectionInputSchema } from "./_collection-input";
import { createCollection } from "./_collection-save";

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const rows = await db
    .select({
      id: collections.id,
      slug: collections.slug,
      name: collections.name,
      description: collections.description,
      status: collections.status,
      productCount: sql<number>`count(${collectionProducts.productId})`.mapWith(Number),
      productIds: sql<string[]>`coalesce(array_agg(${collectionProducts.productId} order by ${collectionProducts.sortOrder}) filter (where ${collectionProducts.productId} is not null), '{}')`,
      onSaleCount: sql<number>`count(*) filter (where ${products.compareAtAmount} > ${products.priceAmount})`.mapWith(Number),
      newCount: sql<number>`count(*) filter (where ${products.label} = ${NEW_LABEL})`.mapWith(Number),
      // New In and Sale have no products of their own, so they borrow a photo from what they show.
      thumbnailUrl: sql<string | null>`(
        SELECT pi.url FROM product_images pi
        INNER JOIN products p ON p.id = pi.product_id
        LEFT JOIN collection_products cp ON cp.product_id = p.id AND cp.collection_id = ${collections.id}
        WHERE CASE ${collections.slug}
          WHEN 'new-in' THEN p.status = 'published' AND p.label = ${NEW_LABEL}
          WHEN 'sale' THEN p.status = 'published' AND p.compare_at_amount > p.price_amount
          ELSE cp.product_id IS NOT NULL
        END
        ORDER BY pi.is_primary DESC, cp.sort_order ASC, pi.sort_order ASC
        LIMIT 1
      )`,
    })
    .from(collections)
    .leftJoin(collectionProducts, eq(collectionProducts.collectionId, collections.id))
    .leftJoin(products, eq(products.id, collectionProducts.productId))
    .groupBy(collections.id)
    // New In and Sale fill themselves, so they count as having products.
    .orderBy(sql`(count(${collectionProducts.productId}) > 0 or ${inArray(collections.slug, ["new-in", "sale"])}) desc`, collections.name);

  return NextResponse.json({ data: rows });
}

export async function POST(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    const created = await createCollection(db, collectionInputSchema.parse(await req.json()));
    revalidatePath("/", "layout");
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
