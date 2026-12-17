/**
 * Payment statuses have two vocabularies: the payments table allows pending / verified / rejected / refunded
 * (payments_status_check), while the dashboard speaks of pending / paid / failed / refunded.
 * Convert at the admin API; everything saved, history included, uses the table's words.
 */
const TO_DB = { pending: "pending", paid: "verified", failed: "rejected", refunded: "refunded" } as const;

export type DashboardPaymentStatus = keyof typeof TO_DB;
export type DbPaymentStatus = (typeof TO_DB)[DashboardPaymentStatus];

/** The table's word for a dashboard status, or null when it is not a payment status. */
export function toDbPaymentStatus(status: unknown): DbPaymentStatus | null {
  return typeof status === "string" && Object.hasOwn(TO_DB, status) ? TO_DB[status as DashboardPaymentStatus] : null;
}

export function toDashboardPaymentStatus(status: string | null | undefined): DashboardPaymentStatus {
  if (status === "verified") return "paid";
  if (status === "rejected") return "failed";
  if (status === "refunded") return "refunded";
  return "pending";
}
