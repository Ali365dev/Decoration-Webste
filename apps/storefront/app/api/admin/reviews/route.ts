import { getDb } from "@dec-walls/db/client";
import {
  reviews as reviewsTable,
  products as productsTable,
  customers as customersTable,
} from "@dec-walls/db/schema";
import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { REVIEW_APPROVED, REVIEW_PENDING, REVIEW_REJECTED } from "@dec-walls/domain/catalog/reviews";
import { guardAdmin } from "../_guard";
import { errorResponse } from "../_respond";

/** GET /api/admin/reviews — returns all reviews with product and customer names. */
export async function GET(req: NextRequest) {
  const guard = guardAdmin(req);
  if (guard) return guard;
  try {
    const db = getDb();
    if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    const rows = await db
      .select({
        id: reviewsTable.id,
        productId: reviewsTable.productId,
        productName: productsTable.name,
        customerId: reviewsTable.customerId,
        customerName: customersTable.fullName,
        rating: reviewsTable.rating,
        title: reviewsTable.title,
        body: reviewsTable.body,
        isApproved: reviewsTable.isApproved,
        createdAt: reviewsTable.createdAt,
      })
      .from(reviewsTable)
      .leftJoin(productsTable, eq(reviewsTable.productId, productsTable.id))
      .leftJoin(customersTable, eq(reviewsTable.customerId, customersTable.id))
      .orderBy(desc(reviewsTable.createdAt));
    return NextResponse.json({ data: rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.productName ?? "Unknown product",
      customerId: r.customerId,
      customerName: r.customerName ?? "Guest",
      rating: r.rating,
      title: r.title,
      body: r.body,
      status: statusName(r.isApproved),
      createdAt: r.createdAt.toISOString(),
    })) });
  } catch (err) {
    return errorResponse(err);
  }
}

const STATUS_VALUE = { approved: REVIEW_APPROVED, pending: REVIEW_PENDING, rejected: REVIEW_REJECTED } as const;
type ReviewStatus = keyof typeof STATUS_VALUE;

function statusName(value: number): ReviewStatus {
  if (value === REVIEW_APPROVED) return "approved";
  if (value === REVIEW_REJECTED) return "rejected";
  return "pending";
}

const patchInput = z.object({ id: z.uuid(), status: z.enum(["approved", "pending", "rejected"]) });
const deleteInput = z.object({ id: z.uuid() });

/** Product pages are cached for a few minutes; refresh the reviewed product's pages now. */
async function refreshProductPages(productId: string) {
  const db = getDb();
  if (!db) return;
  const [product] = await db.select({ slug: productsTable.slug }).from(productsTable).where(eq(productsTable.id, productId)).limit(1);
  if (!product) return;
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/collections/[slug]/products/[productSlug]", "page");
  // The home page's customer reviews block shows the latest approved reviews.
  revalidatePath("/");
}

/** PATCH /api/admin/reviews — body { id, status }: approve, reject or send a review back to waiting. */
export async function PATCH(req: NextRequest) {
  const guard = guardAdmin(req);
  if (guard) return guard;
  try {
    const db = getDb();
    if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    const parsed = patchInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "id and a status of approved, pending or rejected are required" }, { status: 400 });
    const { id, status } = parsed.data;
    const [updated] = await db
      .update(reviewsTable)
      .set({ isApproved: STATUS_VALUE[status] })
      .where(eq(reviewsTable.id, id))
      .returning({ id: reviewsTable.id, productId: reviewsTable.productId });
    if (!updated) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    await refreshProductPages(updated.productId);
    return NextResponse.json({ data: { id: updated.id, status } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/admin/reviews — body { id }. */
export async function DELETE(req: NextRequest) {
  const guard = guardAdmin(req);
  if (guard) return guard;
  try {
    const db = getDb();
    if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    const parsed = deleteInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "id is required" }, { status: 400 });
    const [deleted] = await db
      .delete(reviewsTable)
      .where(eq(reviewsTable.id, parsed.data.id))
      .returning({ id: reviewsTable.id, productId: reviewsTable.productId });
    if (!deleted) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    await refreshProductPages(deleted.productId);
    return NextResponse.json({ data: { id: deleted.id } });
  } catch (err) {
    return errorResponse(err);
  }
}
