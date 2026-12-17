import { NextRequest, NextResponse } from "next/server";
import { describeLine } from "@/lib/cart-line";
import { toDashboardPaymentStatus } from "@/lib/payment-status";
import { getDb } from "@dec-walls/db/client";
import {
  orders,
  orderItems,
  orderAddresses,
  payments,
  customers,
  shipments,
} from "@dec-walls/db/schema";
import { and, desc, eq, isNull } from "drizzle-orm";
import { guardAdmin } from "../../_guard";
import { errorResponse } from "../../_respond";
import { couponUsages, orderStatusHistory, refunds } from "@dec-walls/db/schema";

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
        addons: orderItems.addons,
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
        name: i.title + (itemDetail(i) ? ` — ${itemDetail(i)}` : ""),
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
      paymentStatus: toDashboardPaymentStatus(payment?.status),
      paymentId: payment?.id ?? null,
      receiptPath: payment?.receiptPath ?? null,
      transactionId: payment?.providerRef ?? null,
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
      const result = await db.transaction(async (tx) => {
        // Lock the row so two admins cannot move the same order at once.
        const [current] = await tx
          .select({ status: orders.status })
          .from(orders)
          .where(eq(orders.id, id))
          .for("update");

        if (!current) return { error: "Order not found", code: 404 } as const;
        if (current.status === status) return null;

        const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
        if (!allowed.includes(status)) {
          return { error: `Cannot move order from "${current.status}" to "${status}"`, code: 422 } as const;
        }

        await tx.update(orders).set({ status }).where(eq(orders.id, id));
        await tx.insert(orderStatusHistory).values({
          orderId: id,
          kind: "order",
          fromStatus: current.status,
          toStatus: status,
          note: typeof body.note === "string" && body.note.trim() ? body.note.trim() : null,
        });

        const [payment] = await tx
          .select({ id: payments.id, method: payments.method, status: payments.status, amount: payments.amount })
          .from(payments)
          .where(eq(payments.orderId, id))
          .orderBy(desc(payments.createdAt))
          .limit(1);

        // COD: the courier collected the cash on delivery
        if (status === "delivered" && payment?.method === "cod" && payment.status === "pending") {
          await tx.update(payments).set({ status: "verified" }).where(eq(payments.id, payment.id));
          await tx.insert(orderStatusHistory).values({ orderId: id, kind: "payment", fromStatus: "pending", toStatus: "verified", note: "Cash collected on delivery" });
        }

        if (status === "cancelled" || status === "returned") {
          if (payment?.status === "verified") {
            // Paid orders are refunded in full; the admin can adjust the refund record afterwards.
            await tx.update(payments).set({ status: "refunded" }).where(eq(payments.id, payment.id));
            await tx.insert(refunds).values({ paymentId: payment.id, amount: String(payment.amount), reason: `Order ${status}` });
            await tx.insert(orderStatusHistory).values({ orderId: id, kind: "payment", fromStatus: "verified", toStatus: "refunded", note: `Order ${status}` });
          } else if (payment?.status === "pending") {
            await tx.update(payments).set({ status: "rejected" }).where(eq(payments.id, payment.id));
            await tx.insert(orderStatusHistory).values({ orderId: id, kind: "payment", fromStatus: "pending", toStatus: "rejected", note: `Order ${status}` });
          }
          // Give the discount code's use back so it counts against its limit only for live orders.
          await tx
            .update(couponUsages)
            .set({ releasedAt: new Date() })
            .where(and(eq(couponUsages.orderId, id), isNull(couponUsages.releasedAt)));
        }
        return null;
      });

      if (result) return NextResponse.json({ error: result.error }, { status: result.code });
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

/** "16x20 in · Black frame": the size (when it says more than the title) and any chosen add-ons. */
function itemDetail(i: { title: string; variantTitle: string; addons: { group: string; label: string }[] | null }): string {
  const size = i.variantTitle && i.variantTitle !== i.title ? i.variantTitle : undefined;
  return describeLine(size, i.addons ?? undefined);
}
