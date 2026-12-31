import { getDb } from "@dec-walls/db/client";
import {
  reviews as reviewsTable,
  products as productsTable,
  customers as customersTable,
  settings,
} from "@dec-walls/db/schema";
import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { reviewReplyJoin } from "@dec-walls/domain/catalog";
import { REVIEW_APPROVED, REVIEW_PENDING, REVIEW_REJECTED, replyKey, replyText, reviewPatch } from "@dec-walls/domain/catalog/reviews";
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
        reply: settings.value,
      })
      .from(reviewsTable)
      .leftJoin(productsTable, eq(reviewsTable.productId, productsTable.id))
      .leftJoin(customersTable, eq(reviewsTable.customerId, customersTable.id))
      .leftJoin(settings, reviewReplyJoin)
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
      reply: replyText(r.reply),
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

/** PATCH /api/admin/reviews — body { id, status?, reply? }: approve, reject or send back to waiting, and answer it. */
export async function PATCH(req: NextRequest) {
  const guard = guardAdmin(req);
  if (guard) return guard;
  try {
    const db = getDb();
    if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    const parsed = reviewPatch.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review change" }, { status: 400 });
    const { id, status, reply } = parsed.data;
    const updated = await db.transaction(async (tx) => {
      const columns = { id: reviewsTable.id, productId: reviewsTable.productId };
      const [review] = status
        ? await tx.update(reviewsTable).set({ isApproved: STATUS_VALUE[status] }).where(eq(reviewsTable.id, id)).returning(columns)
        : await tx.select(columns).from(reviewsTable).where(eq(reviewsTable.id, id));
      if (!review || reply === undefined) return review;
      if (reply) {
        const value = { text: reply };
        await tx.insert(settings).values({ key: replyKey(id), value }).onConflictDoUpdate({ target: settings.key, set: { value } });
      } else {
        await tx.delete(settings).where(eq(settings.key, replyKey(id)));
      }
      return review;
    });
    if (!updated) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    await refreshProductPages(updated.productId);
    return NextResponse.json({ data: { id: updated.id, status, reply } });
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
    const { id } = parsed.data;
    const deleted = await db.transaction(async (tx) => {
      await tx.delete(settings).where(eq(settings.key, replyKey(id)));
      const [review] = await tx.delete(reviewsTable).where(eq(reviewsTable.id, id)).returning({ id: reviewsTable.id, productId: reviewsTable.productId });
      return review;
    });
    if (!deleted) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    await refreshProductPages(deleted.productId);
    return NextResponse.json({ data: { id: deleted.id } });
  } catch (err) {
    return errorResponse(err);
  }
}
