import { afterEach, describe, expect, it, vi } from "vitest";
import axios from "../../apps/dashboard/node_modules/axios";
import { getCustomerById, getCustomers } from "../../apps/dashboard/src/services/customers.js";
import { mapOrderRow } from "../../apps/storefront/app/api/admin/_mappers";

const row = { id: "c1", email: "s@example.com", fullName: "Sara Khan", phone: "0300", city: "Multan", createdAt: "2026-12-01T00:00:00.000Z", orderCount: 3, totalSpent: 15000 };
const shown = { id: "c1", name: "Sara Khan", totalOrders: 3, totalSpent: 15000, city: "Multan", joinedAt: row.createdAt };

afterEach(() => vi.restoreAllMocks());

describe("dashboard customers", () => {
  it("lists customers with the names the screens read", async () => {
    vi.spyOn(axios, "get").mockResolvedValue({ data: { data: [row], total: 1 } });
    expect((await getCustomers()).customers[0]).toMatchObject(shown);
  });

  it("opens one customer from the shop, not the sample data", async () => {
    const get = vi.spyOn(axios, "get").mockResolvedValue({ data: { data: row } });
    expect(await getCustomerById("c1")).toMatchObject(shown);
    expect(get).toHaveBeenCalledWith("/api/admin/customers/c1");
  });

  it("uses the email when a customer has no name", async () => {
    vi.spyOn(axios, "get").mockResolvedValue({ data: { data: { ...row, fullName: "" } } });
    expect((await getCustomerById("c1")).name).toBe("s@example.com");
  });

  it("tells the orders list which customer to open", () => {
    const order = { id: "o1", number: "DW-1", status: "pending", total: 1, createdAt: new Date(), customerEmail: null, customerName: null };
    expect(mapOrderRow({ ...order, customerId: "c1" }).customerId).toBe("c1");
    expect(mapOrderRow(order).customerId).toBeNull();
  });
});
