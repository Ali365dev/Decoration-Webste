import { eq, sql } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { couponUsages, discounts } from "@dec-walls/db/schema";
import { validateCoupon, type CouponRow } from "@/app/api/coupons/_coupon-helpers";

type Db = NonNullable<ReturnType<typeof getDb>>;

export async function findCoupon(db: Db, code: string): Promise<CouponRow | null> {
  const [row] = await db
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
      totalUsages: sql<number>`(select count(*) from ${couponUsages} where coupon_id = ${discounts.id})`,
    })
    .from(discounts)
    .where(eq(sql`lower(${discounts.code})`, code.trim().toLowerCase()));
  if (!row) return null;
  return { ...row, value: Number(row.value), minOrderAmount: Number(row.minOrderAmount), totalUsages: Number(row.totalUsages) };
}

/** Whether checkout would accept this code on a large enough order. Unknown counts as no. */
export async function isCouponUsable(code: string): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  try {
    const coupon = await findCoupon(db, code);
    return coupon ? validateCoupon(coupon, Number.MAX_SAFE_INTEGER).valid : false;
  } catch (err) {
    console.error("[promo] could not check the code", err);
    return false;
  }
}
