import { deliveryFee } from "../../../lib/money";
import { z } from "zod/v4";
import { priceAddons, type AddonChoice, type AddonGroup, type PricedAddon } from "@dec-walls/domain/catalog/addons";

export const checkoutSchema = z.object({
  contact: z.object({ email: z.string().trim().toLowerCase().email(), phone: z.string().min(1), whatsapp: z.string() }),
  shipping: z.object({
    fullName: z.string().min(1),
    province: z.string().min(1),
    city: z.string().min(1),
    area: z.string(),
    address: z.string().min(1),
    instructions: z.string(),
    phone: z.string(),
  }),
  paymentMethod: z.enum(["cod", "bank", "jazzcash", "easypaisa"]),
  items: z.array(z.object({
    id: z.string(),
    slug: z.string().min(1),
    name: z.string(),
    // Shown in the cart only. The server prices every line from the catalog.
    price: z.number().nonnegative(),
    quantity: z.number().int().min(1).max(100),
    imageUrl: z.string().nullable(),
    size: z.string().optional(),
    // Labels only. The server looks each one up on the product and prices it for the size.
    addons: z.array(z.object({ group: z.string().max(40), label: z.string().max(60) })).max(5).optional().default([]),
  })).min(1).max(50),
  couponCode: z.string(),
  discount: z.number().min(0),
  receiptPath: z.string().optional().nullable(),
  transactionId: z.string().trim().max(80).optional().default(""),
  // Generated once per checkout attempt in the browser, so a retried request returns the same order.
  idempotencyKey: z.string().trim().min(8).max(80).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutItem = CheckoutInput["items"][number];


export function buildOrderNumber(): string {
  return `DW-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export function calcOrderTotals(subtotal: number, rawDiscount: number): { subtotal: number; discount: number; shipping: number; total: number } {
  const shipping = deliveryFee(subtotal);
  const discount = Math.min(rawDiscount, subtotal);
  return { subtotal, discount, shipping, total: subtotal + shipping - discount };
}

export function mapCheckoutToOrder(input: CheckoutInput) {
  const subtotal = input.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const { shipping, total, discount } = calcOrderTotals(subtotal, input.discount);

  return {
    email: input.contact.email,
    contactName: input.shipping.fullName,
    contactPhone: input.contact.phone,
    whatsapp: input.contact.whatsapp || null,
    status: "pending" as const,
    currency: "PKR",
    subtotalAmount: subtotal,
    shippingAmount: shipping,
    discountAmount: discount,
    totalAmount: total,
    couponCode: input.couponCode || null,
    shippingZoneName: "Standard",
    estimatedDays: 5,
    idempotencyKey: `${input.contact.email}:${Date.now()}`,
  };
}

export type CatalogVariant = { id: string; title: string; sku: string; price: number; isActive: boolean; isDefault: boolean; sortOrder: number };

/**
 * The variant a cart line buys. A line with a size buys the active variant of that title;
 * a line without one buys the default variant, or the first active one when the default is retired.
 */
export function pickVariant(variants: CatalogVariant[], size: string | undefined): CatalogVariant | null {
  const active = variants.filter((v) => v.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  if (size) {
    const wanted = size.trim().toLowerCase();
    return active.find((v) => v.title.trim().toLowerCase() === wanted) ?? null;
  }
  return active.find((v) => v.isDefault) ?? active[0] ?? null;
}

export type PriceLineResult =
  | { ok: true; unitPrice: number; addons: PricedAddon[] }
  | { ok: false; reason: "unknown" | "not_offered" | "missing_required" };

/** Unit price of a line: the variant's price plus each chosen add-on priced for that variant's size. */
export function priceLine(variant: CatalogVariant, groups: AddonGroup[], choices: AddonChoice[]): PriceLineResult {
  const priced = priceAddons(groups, variant.title, choices);
  if (!priced.ok) return priced;
  return { ok: true, unitPrice: variant.price + priced.total, addons: priced.addons };
}
