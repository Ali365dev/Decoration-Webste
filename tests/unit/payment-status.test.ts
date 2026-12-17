import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toDashboardPaymentStatus, toDbPaymentStatus } from "../../apps/storefront/lib/payment-status";
import { mapOrderRow } from "../../apps/storefront/app/api/admin/_mappers";

describe("payment status", () => {
  const all = ["pending", "paid", "failed", "refunded"];
  it("saves only words the payments table accepts", () => {
    const sql = readFileSync("supabase/migrations/20261127000500_constraints_indexes.sql", "utf8");
    const check = sql.slice(sql.indexOf("payments_status_check")).split(";")[0];
    for (const s of all) expect(check).toContain(`'${toDbPaymentStatus(s)}'`);
  });
  it("round-trips every dashboard status", () => {
    expect(all.map((s) => toDashboardPaymentStatus(toDbPaymentStatus(s)))).toEqual(all);
  });
  it("refuses anything else", () => {
    for (const s of ["verified", "toString", "", null, 1]) expect(toDbPaymentStatus(s)).toBeNull();
  });
  it("shows orders in the dashboard's words", () => {
    const row = { id: "1", number: "DW-1", status: "pending", total: 1, createdAt: new Date(), customerEmail: null, customerName: null };
    expect(mapOrderRow({ ...row, paymentStatus: "verified" }).paymentStatus).toBe("paid");
    expect(mapOrderRow({ ...row, paymentStatus: null }).paymentStatus).toBe("pending");
  });
});
