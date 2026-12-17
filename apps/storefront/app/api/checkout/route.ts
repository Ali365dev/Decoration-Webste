import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import {
  orders,
  orderItems,
  orderAddresses,
  orderStatusHistory,
  payments,
  discounts,
  couponUsages,
  products,
  productVariants,
} from "@dec-walls/db/schema";
import { eq, inArray, sql } from "drizzle-orm";
import {
  buildOrderNumber,
  calcOrderTotals,
  checkoutSchema,
  pickVariant,
  priceLine,
  type CatalogVariant,
  type CheckoutInput,
} from "./_checkout-helpers";
import { parseAddonGroups, type PricedAddon } from "@dec-walls/domain/catalog/addons";
import { getSignedInUser, resolveCustomerId } from "./_checkout-customer";
import { validateCoupon } from "../coupons/_coupon-helpers";
import { loadPublicPaymentConfig } from "../payments/_load-config";
import { isMethodAvailable } from "../../../lib/payment-config";

type PricedLine = {
  productId: string;
  variantId: string;
  sku: string;
  title: string;
  variantTitle: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string | null;
  addons: PricedAddon[];
};

class CheckoutError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

/** Prices every cart line from the catalog. Client prices are never trusted. */
async function priceLines(db: NonNullable<ReturnType<typeof getDb>>, input: CheckoutInput): Promise<PricedLine[]> {
  const slugs = Array.from(new Set(input.items.map((i) => i.slug)));
  const productRows = await db
    .select({ id: products.id, slug: products.slug, name: products.name, status: products.status, addons: products.addons })
    .from(products)
    .where(inArray(products.slug, slugs));
  const bySlug = new Map(productRows.map((p) => [p.slug, p]));

  const variantRows = productRows.length
    ? await db
        .select({
          id: productVariants.id,
          productId: productVariants.productId,
          title: productVariants.title,
          sku: productVariants.sku,
          price: productVariants.priceAmount,
          isActive: productVariants.isActive,
          isDefault: productVariants.isDefault,
          sortOrder: productVariants.sortOrder,
        })
        .from(productVariants)
        .where(inArray(productVariants.productId, productRows.map((p) => p.id)))
    : [];
  const variantsByProduct = new Map<string, CatalogVariant[]>();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push({ ...v, price: Number(v.price) });
    variantsByProduct.set(v.productId, list);
  }

  return input.items.map((item) => {
    const product = bySlug.get(item.slug);
    if (!product || product.status !== "published") {
      throw new CheckoutError(`"${item.name}" is no longer available. Remove it from your cart to continue.`, 409);
    }
    const variant = pickVariant(variantsByProduct.get(product.id) ?? [], item.size);
    if (!variant) {
      throw new CheckoutError(`"${item.name}"${item.size ? ` in ${item.size}` : ""} is no longer available.`, 409);
    }
    const priced = priceLine(variant, parseAddonGroups(product.addons), item.addons ?? []);
    if (!priced.ok) {
      throw new CheckoutError(`"${item.name}" is not available in that frame. Choose another frame to continue.`, 409);
    }
    return {
      productId: product.id,
      variantId: variant.id,
      sku: variant.sku,
      title: product.name,
      variantTitle: item.size ?? (variant.title === "Default" ? "" : variant.title),
      quantity: item.quantity,
      unitPrice: priced.unitPrice,
      imageUrl: item.imageUrl,
      addons: priced.addons,
    };
  });
}

export async function POST(req: NextRequest) {
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  let input: CheckoutInput;
  try {
    input = checkoutSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Some checkout details are missing. Check the form and try again." }, { status: 400 });
  }

  const idempotencyKey = input.idempotencyKey ? `${input.contact.email}:${input.idempotencyKey}` : null;
  if (idempotencyKey) {
    const [existing] = await db
      .select({ id: orders.id, number: orders.number, total: orders.totalAmount })
      .from(orders)
      .where(eq(orders.idempotencyKey, idempotencyKey));
    if (existing) return NextResponse.json({ orderNumber: existing.number, orderId: existing.id, total: Number(existing.total) });
  }

  // A page left open can still offer a method that has since been switched off.
  if (!isMethodAvailable(await loadPublicPaymentConfig(), input.paymentMethod)) {
    return NextResponse.json({ error: "That payment method is not available. Reload the page and choose another." }, { status: 409 });
  }

  let lines: PricedLine[];
  try {
    lines = await priceLines(db, input);
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: err.status });
    throw err;
  }
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

  // signed-in customers order under their own account; guests are matched by email
  const user = await getSignedInUser().catch(() => null);
  const customerId = await resolveCustomerId(db, user, {
    email: input.contact.email,
    fullName: input.shipping.fullName,
    phone: input.contact.phone,
  });

  // Server-side coupon validation. The discount the browser sends is ignored.
  let validatedDiscount = 0;
  let couponId: string | null = null;
  const couponCode = input.couponCode.trim().toUpperCase();
  if (couponCode) {
    const [couponRow] = await db
      .select({
        id: discounts.id,
        code: discounts.code,
        type: discounts.type,
        value: discounts.value,
        isActive: discounts.isActive,
        startsAt: discounts.startsAt,
        endsAt: discounts.endsAt,
        minOrderAmount: discounts.minOrderAmount,
        usageLimit: discounts.usageLimit,
        totalUsages: sql<number>`(select count(*) from coupon_usages where coupon_id = ${discounts.id} and released_at is null)`,
      })
      .from(discounts)
      .where(eq(sql`lower(${discounts.code})`, couponCode.toLowerCase()));

    if (!couponRow) return NextResponse.json({ error: "That discount code is not valid" }, { status: 400 });

    const result = validateCoupon(
      {
        ...couponRow,
        value: Number(couponRow.value),
        minOrderAmount: Number(couponRow.minOrderAmount),
        totalUsages: Number(couponRow.totalUsages),
      },
      subtotal,
    );
    if (!result.valid) return NextResponse.json({ error: result.message ?? "That discount code is not valid" }, { status: 400 });

    validatedDiscount = result.discountAmount;
    couponId = couponRow.id;
  }

  const { shipping, total, discount } = calcOrderTotals(subtotal, validatedDiscount);
  const number = buildOrderNumber();

  try {
    // One transaction: an order is never saved without its lines, address and payment.
    const order = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(orders)
        .values({
          number,
          customerId,
          email: input.contact.email,
          status: "pending",
          currency: "PKR",
          subtotalAmount: String(subtotal),
          shippingAmount: String(shipping),
          totalAmount: String(total),
          contactName: input.shipping.fullName,
          contactPhone: input.contact.phone,
          whatsapp: input.contact.whatsapp || null,
          discountAmount: String(discount),
          couponCode: couponId ? couponCode : null,
          shippingZoneName: "Standard",
          estimatedDays: 5,
          idempotencyKey: idempotencyKey ?? `${input.contact.email}:${number}`,
        })
        .returning({ id: orders.id, number: orders.number });

      if (couponId) {
        await tx.execute(sql`update orders set coupon_id = ${couponId} where id = ${inserted.id}`);
      }

      await tx.insert(orderItems).values(
        lines.map((l) => ({
          orderId: inserted.id,
          productId: l.productId,
          variantId: l.variantId,
          title: l.title,
          variantTitle: l.variantTitle,
          sku: l.sku,
          quantity: l.quantity,
          unitPriceAmount: String(l.unitPrice),
          imageUrl: l.imageUrl,
          addons: l.addons.length ? l.addons : null,
        })),
      );

      await tx.insert(orderAddresses).values({
        orderId: inserted.id,
        type: "shipping",
        fullName: input.shipping.fullName,
        line1: input.shipping.address,
        city: input.shipping.city,
        region: input.shipping.province,
        country: "PK",
        phone: input.shipping.phone || input.contact.phone,
        area: input.shipping.area || null,
        instructions: input.shipping.instructions || null,
      });

      await tx.insert(payments).values({
        orderId: inserted.id,
        provider: "manual",
        providerRef: input.transactionId || null,
        status: "pending",
        method: input.paymentMethod,
        amount: String(total),
        currency: "PKR",
        receiptPath: input.receiptPath ?? null,
      });

      await tx.insert(orderStatusHistory).values({
        orderId: inserted.id,
        kind: "order",
        fromStatus: null,
        toStatus: "pending",
        note: "Order placed on the storefront",
      });

      if (couponId && customerId && discount > 0) {
        await tx.insert(couponUsages).values({
          couponId,
          orderId: inserted.id,
          customerId,
          discountAmount: String(discount),
        });
      }

      return inserted;
    });

    return NextResponse.json({ orderNumber: order.number, orderId: order.id, total });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    // A parallel retry with the same key won the race: return that order.
    if (idempotencyKey && msg.includes("orders_idempotency_uq")) {
      const [existing] = await db
        .select({ id: orders.id, number: orders.number, total: orders.totalAmount })
        .from(orders)
        .where(eq(orders.idempotencyKey, idempotencyKey));
      if (existing) return NextResponse.json({ orderNumber: existing.number, orderId: existing.id, total: Number(existing.total) });
    }
    console.error("[checkout] order failed", msg);
    return NextResponse.json({ error: "We could not place your order. Nothing was charged. Please try again." }, { status: 500 });
  }
}
