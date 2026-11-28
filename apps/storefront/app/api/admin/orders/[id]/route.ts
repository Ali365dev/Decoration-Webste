import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import {
  orders,
  orderItems,
  orderAddresses,
  payments,
  customers,
  shipments,
} from "@dec-walls/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { guardAdmin } from "../../_guard";
import { errorResponse } from "../../_respond";
import { refunds } from "@dec-walls/db/schema";

// Valid forward transitions for an order
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending:    ["processing", "cancelled"],
  processing: ["shipped",    "cancelled"],
  shipped:    ["delivered",  "returned",  "cancelled"],
  delivered:  ["returned"],
  cancelled:  [],
  returned:   [],
};

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { id } = await params;

  const [order] = await db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      currency: orders.currency,
      subtotalAmount: orders.subtotalAmount,
      shippingAmount: orders.shippingAmount,
      totalAmount: orders.totalAmount,
      discountAmount: orders.discountAmount,
      couponCode: orders.couponCode,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      whatsapp: orders.whatsapp,
      email: orders.email,
      shippingZoneName: orders.shippingZoneName,
      estimatedDays: orders.estimatedDays,
      createdAt: orders.createdAt,
      customerId: orders.customerId,
      customerName: customers.fullName,
      customerEmail: customers.email,
      customerPhone: customers.phone,
    })
    .from(orders)
    .leftJoin(customers, eq(orders.customerId, customers.id))
    .where(eq(orders.id, id));

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const [items, addresses, paymentRows, shipmentRows] = await Promise.all([
    db
      .select({
        id: orderItems.id,
        title: orderItems.title,
        variantTitle: orderItems.variantTitle,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPriceAmount,
        imageUrl: orderItems.imageUrl,
        sku: orderItems.sku,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, id)),

    db
      .select()
      .from(orderAddresses)
      .where(and(eq(orderAddresses.orderId, id), eq(orderAddresses.type, "shipping"))),

    db
      .select()
      .from(payments)
      .where(eq(payments.orderId, id))
      .orderBy(desc(payments.createdAt))
      .limit(1),

    db
      .select()
      .from(shipments)
      .where(eq(shipments.orderId, id))
      .orderBy(desc(shipments.createdAt))
      .limit(1),
  ]);

  const shipping = addresses[0] ?? null;
  const payment = paymentRows[0] ?? null;
  const shipment = shipmentRows[0] ?? null;

  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.number,
      status: order.status,
      currency: order.currency,
      subtotal: Number(order.subtotalAmount),
      shipping: Number(order.shippingAmount),
      discount: Number(order.discountAmount),
      total: Number(order.totalAmount),
      couponCode: order.couponCode,
      createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt,
      email: order.email,
      contactName: order.contactName,
      contactPhone: order.contactPhone,
      whatsapp: order.whatsapp,
      // Flat customer fields (also nested for components that expect .customer.*)
      customerName: order.customerName ?? order.contactName ?? "Guest",
      customerEmail: order.customerEmail ?? order.email ?? "",
      customerPhone: order.customerPhone ?? order.contactPhone ?? "",
      customerId: order.customerId,
      customer: {
        id: order.customerId,
        name: order.customerName ?? order.contactName ?? "Guest",
        email: order.customerEmail ?? order.email ?? "",
        phone: order.customerPhone ?? order.contactPhone ?? "",
      },
      items: items.map((i) => ({
        id: i.id,
        name: i.title + (i.variantTitle && i.variantTitle !== i.title ? ` — ${i.variantTitle}` : ""),
        price: Number(i.unitPrice),
        qty: i.quantity,
        imageUrl: i.imageUrl,
        sku: i.sku,
      })),
      shippingAddress: shipping
        ? {
            fullName: shipping.fullName,
            address: [shipping.line1, shipping.line2, shipping.area].filter(Boolean).join(", "),
            city: shipping.city,
            region: shipping.region,
            country: shipping.country,
            phone: shipping.phone,
            instructions: shipping.instructions,
          }
        : null,
      paymentMethod: payment?.method ?? "cod",
      paymentStatus: payment?.status ?? "pending",
      paymentId: payment?.id ?? null,
      receiptPath: payment?.receiptPath ?? null,
      trackingNumber: shipment?.trackingNumber ?? null,
      courier: shipment?.carrier ?? null,
      shipmentId: shipment?.id ?? null,
      shipmentStatus: shipment?.status ?? null,
    },
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { id } = await params;
  try {
    await db.delete(orders).where(eq(orders.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { id } = await params;

  try {
    const body = await req.json();
    const { status, trackingNumber, courier } = body;

    // ── Order status update ────────────────────────────────────
    if (status) {
      // Load current order to validate transition
      const [current] = await db
        .select({ status: orders.status })
        .from(orders)
        .where(eq(orders.id, id));

      if (!current) return NextResponse.json({ error: "Order not found" }, { status: 404 });

      const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
      if (current.status !== status && !allowed.includes(status)) {
        return NextResponse.json(
          { error: `Cannot move order from "${current.status}" to "${status}"` },
          { status: 422 },
        );
      }

      await db.update(orders).set({ status }).where(eq(orders.id, id));

      // COD: auto-mark payment as paid when delivered
      if (status === "delivered") {
        const [payment] = await db
          .select({ id: payments.id, method: payments.method, status: payments.status })
          .from(payments)
          .where(eq(payments.orderId, id))
          .orderBy(desc(payments.createdAt))
          .limit(1);

        if (payment && payment.method === "cod" && payment.status === "pending") {
          await db.update(payments).set({ status: "paid" }).where(eq(payments.id, payment.id));
        }
      }

      // cancelled / returned: flag payment as failed if still pending
      if ((status === "cancelled" || status === "returned")) {
        const [payment] = await db
          .select({ id: payments.id, status: payments.status })
          .from(payments)
          .where(eq(payments.orderId, id))
          .orderBy(desc(payments.createdAt))
          .limit(1);

        if (payment && payment.status === "paid") {
          // already paid — flag for refund but don't auto-refund
          await db.update(payments).set({ status: "refunded" }).where(eq(payments.id, payment.id));
          await db.insert(refunds).values({
            paymentId: payment.id,
            amount: "0", // admin will fill in actual amount
            reason: `Order ${status}`,
          });
        } else if (payment && payment.status === "pending") {
          await db.update(payments).set({ status: "failed" }).where(eq(payments.id, payment.id));
        }
      }
    }

    // ── Tracking / courier ─────────────────────────────────────
    if (trackingNumber !== undefined || courier !== undefined) {
      const [existing] = await db
        .select({ id: shipments.id })
        .from(shipments)
        .where(eq(shipments.orderId, id))
        .orderBy(desc(shipments.createdAt))
        .limit(1);

      if (existing) {
        await db
          .update(shipments)
          .set({
            ...(trackingNumber !== undefined ? { trackingNumber } : {}),
            ...(courier !== undefined ? { carrier: courier } : {}),
          })
          .where(eq(shipments.id, existing.id));
      } else {
        await db.insert(shipments).values({
          orderId: id,
          trackingNumber: trackingNumber ?? null,
          carrier: courier ?? null,
          status: "in_transit",
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
