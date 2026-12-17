import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { findCoupon } from "@/lib/find-coupon";
import { validateCoupon } from "../_coupon-helpers";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code")?.trim().toUpperCase();
  const subtotalParam = searchParams.get("subtotal");

  if (!code) return NextResponse.json({ valid: false, discountAmount: 0, message: "No code provided" });

  const subtotal = subtotalParam ? Number(subtotalParam) : 0;
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    return NextResponse.json({ valid: false, discountAmount: 0, message: "Invalid subtotal" });
  }

  const db = getDb();
  if (!db) return NextResponse.json({ valid: false, discountAmount: 0, message: "Service unavailable" }, { status: 503 });

  const coupon = await findCoupon(db, code);
  if (!coupon) return NextResponse.json({ valid: false, discountAmount: 0, message: "Invalid or inactive coupon" });

  const result = validateCoupon(coupon, subtotal);
  return NextResponse.json(result);
}
