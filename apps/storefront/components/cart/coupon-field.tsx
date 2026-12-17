"use client";

import { useState } from "react";
import type { useCoupon } from "@/hooks/use-coupon";
import s from "./coupon-field.module.css";

/** Discount code entry for the bag and checkout summaries. */
export function CouponField({ coupon, id = "coupon" }: { coupon: ReturnType<typeof useCoupon>; id?: string }) {
  const [input, setInput] = useState("");

  return (
    <div className={s.block}>
      {coupon.coupon ? (
        <div className={s.applied}>
          <span><strong>{coupon.coupon.code}</strong> applied</span>
          <button type="button" className={s.remove} onClick={() => { coupon.remove(); setInput(""); }}>Remove</button>
        </div>
      ) : (
        <div className={s.row}>
          <label htmlFor={id} className="sr-only">Discount code</label>
          <input
            id={id}
            type="text"
            className={s.input}
            placeholder="Discount code"
            autoComplete="off"
            value={input}
            aria-invalid={Boolean(coupon.error)}
            aria-describedby={coupon.error ? `${id}-error` : undefined}
            onChange={(e) => { setInput(e.target.value); coupon.clearError(); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); coupon.apply(input); } }}
          />
          <button type="button" className={s.apply} onClick={() => coupon.apply(input)} disabled={!input.trim() || coupon.busy}>
            {coupon.busy ? "Checking" : "Apply"}
          </button>
        </div>
      )}
      {coupon.error && <p id={`${id}-error`} className={s.error} role="alert">{coupon.error}</p>}
    </div>
  );
}
