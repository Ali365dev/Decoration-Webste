import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { customers, orders, payments } from "@dec-walls/db/schema";
import { guardAdmin } from "../_guard";
import { mapPaymentRow } from "../_mappers";
import { errorResponse } from "../_respond";

/**
 * GET /api/admin/payments — prepaid payments still to verify, oldest first. The same rule as the sidebar's
 * count (nav-counts): pending, not cash on delivery, on an order that is still going ahead.
 * Approving or rejecting one is PATCH /api/admin/orders.
 */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    const rows = await db
      .select({
        id: payments.id,
        orderId: orders.id,
        orderNumber: orders.number,
        orderStatus: orders.status,
        method: payments.method,
        amount: payments.amount,
        transactionId: payments.providerRef,
        receiptPath: payments.receiptPath,
        createdAt: payments.createdAt,
        contactName: orders.contactName,
        accountName: customers.fullName,
        phone: orders.contactPhone,
      })
      .from(payments)
      .innerJoin(orders, eq(orders.id, payments.orderId))
      .leftJoin(customers, eq(customers.id, orders.customerId))
      .where(and(
        eq(payments.status, "pending"),
        ne(payments.method, "cod"),
        sql`${orders.status} NOT IN ('cancelled', 'refunded', 'returned')`,
      ))
      .orderBy(asc(payments.createdAt));
    return NextResponse.json({ data: rows.map(mapPaymentRow) });
  } catch (err) {
    return errorResponse(err);
  }
}
