import { beforeEach, describe, expect, it, vi } from "vitest";
import { drizzle } from "drizzle-orm/pg-proxy";

const id = "3f2b8c1e-9a4d-4b6e-8f10-2c3d4e5f6a7b";
const state = vi.hoisted(() => ({ queries: [] as { sql: string; params: unknown[] }[], rows: [] as unknown[][] }));

vi.mock("../../apps/storefront/app/api/admin/_guard", () => ({ guardAdmin: () => null }));
vi.mock("@dec-walls/db/client", () => {
  // A stand-in database: records each query and answers with `state.rows`.
  const db = drizzle(async (sql, params) => {
    state.queries.push({ sql, params });
    return { rows: state.rows };
  });
  return { getDb: () => db };
});

const { PUT } = await import("../../apps/storefront/app/api/admin/inventory/route");
const put = (body: unknown) => PUT(new Request("http://x", { method: "PUT", body: JSON.stringify(body) }) as never);

beforeEach(() => {
  state.queries = [];
  state.rows = [[id, 57]];
});

describe("admin stock API", () => {
  it("sets one size to the number given", async () => {
    const res = await put({ variantId: id, quantity: 12 });
    expect(res.status).toBe(200);
    expect(state.queries).toHaveLength(1);
    expect(state.queries[0]!.sql).toMatch(/^update "product_variants" set "inventory_quantity" = \$1.* where "product_variants"."id" = \$2/);
    expect(state.queries[0]!.params).toEqual([12, id]);
  });

  it("adds to the stock the size has now", async () => {
    const res = await put({ variantId: id, add: 50 });
    expect(state.queries[0]!.sql).toMatch(/"inventory_quantity" = "product_variants"."inventory_quantity" \+ \$1/);
    expect(state.queries[0]!.params).toEqual([50, id]);
    expect((await res.json()).data.inventoryQuantity).toBe(57);
  });

  it.each([{ quantity: -1 }, { quantity: 1.5 }, { quantity: "5" }, { add: 0 }, { quantity: 5, add: 5 }, {}])("refuses %j", async (change) => {
    expect((await put({ variantId: id, ...change })).status).toBe(400);
    expect(state.queries).toHaveLength(0);
  });

  it("says so when the size does not exist", async () => {
    state.rows = [];
    expect((await put({ variantId: id, quantity: 5 })).status).toBe(404);
  });
});
