/** Rupee amounts on cart, checkout and account screens: "Rs 20,290". Paisa only when there are any. */
export function formatRs(amount: number, currency = "PKR"): string {
  const hasFraction = Math.round(amount * 100) % 100 !== 0;
  const n = amount.toLocaleString("en-PK", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return currency === "PKR" ? `Rs ${n}` : `${currency} ${n}`;
}

export const FREE_DELIVERY_THRESHOLD = 5000;
export const DELIVERY_FEE = 200;

export function deliveryFee(subtotal: number): number {
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}
