import { describe, expect, it } from "vitest";
import { mapPaymentRow } from "../../apps/storefront/app/api/admin/_mappers";
import { unpaidShipments } from "../../apps/dashboard/src/utils/orderGuards";

describe("mapPaymentRow", () => {
  const row = {
    id: "p1", orderId: "o1", orderNumber: "DW-1", orderStatus: "pending", method: "bank", amount: "14500.00",
    transactionId: null, receiptPath: "a.png", createdAt: new Date("2026-12-01T10:00:00Z"),
    contactName: "Sara", accountName: null, phone: "03001234567",
  };
  it("gives the dashboard numbers, ISO dates and the checkout name", () => {
    expect(mapPaymentRow(row)).toEqual({
      id: "p1", orderId: "o1", orderNumber: "DW-1", orderStatus: "pending", method: "bank", amount: 14500,
      transactionId: "", receiptPath: "a.png", createdAt: "2026-12-01T10:00:00.000Z", customerName: "Sara", phone: "03001234567",
    });
  });
  it("falls back to the account name, then Guest", () => {
    expect(mapPaymentRow({ ...row, contactName: null, accountName: "Ali" }).customerName).toBe("Ali");
    expect(mapPaymentRow({ ...row, contactName: null }).customerName).toBe("Guest");
  });
});

describe("unpaidShipments", () => {
  const o = (id: string, paymentMethod: string, paymentStatus: string) => ({ id, paymentMethod, paymentStatus });
  const list = [o("a", "bank", "pending"), o("b", "cod", "pending"), o("c", "jazzcash", "paid"), o("d", "easypaisa", "failed")];
  it("flags prepaid orders that are not paid when shipping or delivering", () => {
    expect(unpaidShipments(list, "shipped").map((x: { id: string }) => x.id)).toEqual(["a", "d"]);
    expect(unpaidShipments(list, "delivered").map((x: { id: string }) => x.id)).toEqual(["a", "d"]);
  });
  it("never flags other status changes", () => {
    expect(unpaidShipments(list, "processing")).toEqual([]);
    expect(unpaidShipments(list, "cancelled")).toEqual([]);
  });
});
