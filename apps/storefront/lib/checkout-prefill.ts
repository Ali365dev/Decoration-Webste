import { desc, eq } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { addresses, customers, orderAddresses, orders } from "@dec-walls/db/schema";
import { withCustomer } from "@dec-walls/db/with-customer";
import { getSignedInUser } from "./customer-session";
import { provinceValue } from "./pakistan";

export type CheckoutPrefill = { email: string; phone: string; fullName: string; address: string; province: string; city: string };

/**
 * The signed-in customer's details for the checkout form: their default saved address, or else the
 * one on their latest order. Null for guests. A failed lookup only means less is filled in.
 */
export async function loadCheckoutPrefill(): Promise<CheckoutPrefill | null> {
  const user = await getSignedInUser().catch(() => null);
  if (!user) return null;
  const base: CheckoutPrefill = { email: user.email, phone: "", fullName: user.fullName ?? "", address: "", province: "", city: "" };
  const db = getDb();
  if (!db) return base;

  try {
    return await withCustomer(db, user.id, async (tx) => {
      const [me] = await tx
        .select({ fullName: customers.fullName, phone: customers.phone })
        .from(customers)
        .where(eq(customers.authUserId, user.id));
      const [saved] = await tx
        .select({ fullName: addresses.fullName, line1: addresses.line1, line2: addresses.line2, city: addresses.city, region: addresses.region, phone: addresses.phone })
        .from(addresses)
        .orderBy(desc(addresses.isDefault))
        .limit(1);
      const [last] = saved
        ? []
        : await tx
            .select({ fullName: orderAddresses.fullName, line1: orderAddresses.line1, line2: orderAddresses.line2, city: orderAddresses.city, region: orderAddresses.region, phone: orderAddresses.phone })
            .from(orderAddresses)
            .innerJoin(orders, eq(orders.id, orderAddresses.orderId))
            .where(eq(orderAddresses.type, "shipping"))
            .orderBy(desc(orders.createdAt))
            .limit(1);
      const place = saved ?? last;
      const province = provinceValue(place?.region);
      return {
        email: user.email,
        phone: me?.phone || place?.phone || "",
        fullName: place?.fullName || me?.fullName || base.fullName,
        address: [place?.line1, place?.line2].filter(Boolean).join(", "),
        province,
        // The city list depends on the province, so one is no use without the other.
        city: province ? (place?.city ?? "") : "",
      };
    });
  } catch (err) {
    console.error("[checkout] saved details could not be read", err instanceof Error ? err.message : err);
    return base;
  }
}
