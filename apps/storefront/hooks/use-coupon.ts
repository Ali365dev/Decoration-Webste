import { useEffect, useState } from "react";
import { useCart } from "@/app/cart-context";

/**
 * The discount code on the bag, shared by the bag and checkout pages. It is checked again whenever
 * the subtotal changes, and dropped with a reason when it no longer applies.
 */
export function useCoupon() {
  const { couponCode, setCouponCode, subtotal } = useCart();
  const [checked, setChecked] = useState<{ code: string; discount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!couponCode || subtotal <= 0) return;
    let stale = false;
    fetch(`/api/coupons/validate?code=${encodeURIComponent(couponCode)}&subtotal=${subtotal}`)
      .then((res) => res.json() as Promise<{ valid: boolean; discountAmount: number; message: string | null }>)
      .then((data) => {
        if (stale) return;
        if (data.valid) {
          setChecked({ code: couponCode, discount: data.discountAmount });
          setError(null);
        } else {
          setError(data.message ?? "That code is not valid");
          setCouponCode(null);
        }
      })
      .catch(() => {
        if (stale) return;
        setError("Could not check the code. Try again.");
        setCouponCode(null);
      });
    return () => { stale = true; };
  }, [couponCode, subtotal, setCouponCode]);

  const coupon = couponCode && checked?.code === couponCode ? checked : null;
  return {
    coupon,
    discount: coupon ? Math.min(coupon.discount, subtotal) : 0,
    error,
    busy: Boolean(couponCode) && !coupon,
    apply: (input: string) => {
      const code = input.trim().toUpperCase();
      if (!code) return;
      setError(null);
      setCouponCode(code);
    },
    remove: () => { setError(null); setCouponCode(null); },
    clearError: () => setError(null),
  };
}
