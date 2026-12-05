import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { orders, customers, orderStatusHistory, payments, refunds } from "@dec-walls/db/schema";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { guardAdmin } from "../_guard";
import { mapOrderRow } from "../_mappers";
import { errorResponse } from "../_respond";

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const status = searchParams.get("status");
  const customerId = searchParams.get("customerId");

  const filters: SQL[] = [];
  if (q) {
    const search = or(ilike(orders.number, `%${q}%`), ilike(orders.email, `%${q}%`), ilike(orders.contactName, `%${q}%`));
    if (search) filters.push(search);
  }
  if (status) filters.push(eq(orders.status, status as never));
  if (customerId) {
    if (!/^[0-9a-f-]{36}$/i.test(customerId)) return NextResponse.json({ data: [], total: 0 });
    filters.push(eq(orders.customerId, customerId));
  }

  // Subquery: latest payment row per order
  const latestPayment = db
    .selectDistinctOn([payments.orderId], {
      orderId: payments.orderId,
      paymentStatus: payments.status,
      paymentMethod: payments.method,
      receiptPath: payments.receiptPath,
      paymentId: payments.id,
    })
    .from(payments)
    .orderBy(payments.orderId, desc(payments.createdAt))
    .as("lp");

  const rows = await db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      total: orders.totalAmount,
      createdAt: orders.createdAt,
      customerEmail: orders.email,
      customerName: customers.fullName,
      contactName: orders.contactName,
      paymentStatus: latestPayment.paymentStatus,
      paymentMethod: latestPayment.paymentMethod,
      receiptPath: latestPayment.receiptPath,
      paymentId: latestPayment.paymentId,
    })
    .from(orders)
    .leftJoin(customers, eq(orders.customerId, customers.id))
    .leftJoin(latestPayment, eq(latestPayment.orderId, orders.id))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(200);

  return NextResponse.json({
    data: rows.map((r) => mapOrderRow({
      ...r,
      customerName: r.customerName ?? r.contactName ?? null,
    })),
    total: rows.length,
  });
}

export async function PATCH(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  try {
    const { paymentId, paymentStatus, refundAmount, refundReason } = await req.json();
    if (!paymentId || !paymentStatus) return NextResponse.json({ error: "paymentId and paymentStatus required" }, { status: 400 });

    // Load current payment to prevent duplicate refund records
    const [current] = await db
      .select({ status: payments.status, amount: payments.amount, orderId: payments.orderId })
      .from(payments)
      .where(eq(payments.id, paymentId));

    if (!current) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    if (!["pending", "paid", "failed", "refunded"].includes(paymentStatus)) {
      return NextResponse.json({ error: "Unknown payment status" }, { status: 400 });
    }
    if (current.status === paymentStatus) return NextResponse.json({ ok: true });

    await db.update(payments).set({ status: paymentStatus }).where(eq(payments.id, paymentId));
    await db.insert(orderStatusHistory).values({
      orderId: current.orderId,
      kind: "payment",
      fromStatus: current.status,
      toStatus: paymentStatus,
      note: null,
    });

    // Create refund record when transitioning TO refunded
    if (paymentStatus === "refunded" && current?.status !== "refunded") {
      const amount = refundAmount ?? current?.amount ?? "0";
      await db.insert(refunds).values({
        paymentId,
        amount: String(amount),
        reason: refundReason ?? "Admin initiated refund",
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
