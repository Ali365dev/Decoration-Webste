import { getDb } from "@dec-walls/db/client";
import {
  reviews as reviewsTable,
  products as productsTable,
  customers as customersTable,
} from "@dec-walls/db/schema";
import { desc, eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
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
      // Map 1 → approved, 0 → pending (no "rejected" in schema yet)
      status: r.isApproved === 1 ? "approved" : "pending",
      createdAt: r.createdAt.toISOString(),
    })) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** PATCH /api/admin/reviews/:id — update status or add admin reply */
export async function PATCH(req: NextRequest) {
  const guard = guardAdmin(req);
  if (guard) return guard;
  try {
    const db = getDb();
    if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    const { id, status } = await req.json() as { id: string; status: "approved" | "pending" };
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    const isApproved = status === "approved" ? 1 : 0;
    const [updated] = await db
      .update(reviewsTable)
      .set({ isApproved })
      .where(eq(reviewsTable.id, id))
      .returning({ id: reviewsTable.id });
    if (!updated) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    return NextResponse.json({ data: { id: updated.id, status } });
  } catch (err) {
    return errorResponse(err);
  }
}

/** DELETE /api/admin/reviews/:id */
export async function DELETE(req: NextRequest) {
  const guard = guardAdmin(req);
  if (guard) return guard;
  try {
    const db = getDb();
    if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    const { id } = await req.json() as { id: string };
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    await db.delete(reviewsTable).where(eq(reviewsTable.id, id));
    return NextResponse.json({ data: { id } });
  } catch (err) {
    return errorResponse(err);
  }
}
