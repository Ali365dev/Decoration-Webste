import { beforeEach, describe, expect, it, vi } from "vitest";
import { drizzle } from "drizzle-orm/pg-proxy";

const id = "3f2b8c1e-9a4d-4b6e-8f10-2c3d4e5f6a7b";
const productId = "4f2b8c1e-9a4d-4b6e-8f10-2c3d4e5f6a7b";
const state = vi.hoisted(() => ({ queries: [] as { sql: string; params: unknown[] }[], found: true }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("../../apps/storefront/app/api/admin/_guard", () => ({ guardAdmin: () => null }));
vi.mock("@dec-walls/db/client", () => {
  // A stand-in database: records each query and answers with one review.
  const db = drizzle(async (sql, params) => {
    state.queries.push({ sql, params });
    if (/from "products"/.test(sql)) return { rows: [["quran-cover"]] };
    return { rows: state.found && /"reviews"/.test(sql) ? [[id, productId]] : [] };
  });
  return { getDb: () => Object.assign(db, { transaction: (run: (tx: typeof db) => unknown) => run(db) }) };
});

const { PATCH, DELETE } = await import("../../apps/storefront/app/api/admin/reviews/route");
const call = (handler: typeof PATCH, body: unknown) => handler(new Request("http://x", { method: "POST", body: JSON.stringify(body) }) as never);
const writes = () => state.queries.filter((q) => /^(insert|update|delete)/.test(q.sql));

beforeEach(() => {
  state.queries = [];
  state.found = true;
});

describe("admin reviews API", () => {
  it("saves a reply under its review and leaves the review's status alone", async () => {
    const res = await call(PATCH, { id, reply: " Thank you " });
    expect(res.status).toBe(200);
    expect(writes()).toHaveLength(1);
    expect(writes()[0]!.sql).toMatch(/^insert into "settings".*on conflict/);
    expect(writes()[0]!.params).toContain(`review.reply.${id}`);
    expect(JSON.stringify(writes()[0]!.params)).toContain("Thank you");
  });

  it("removes the reply when it is empty", async () => {
    await call(PATCH, { id, reply: "" });
    expect(writes().map((q) => [q.sql.slice(0, 22), q.params])).toEqual([['delete from "settings"', [`review.reply.${id}`]]]);
  });

  it("approves without touching the reply", async () => {
    await call(PATCH, { id, status: "approved" });
    expect(writes()).toHaveLength(1);
    expect(writes()[0]!.sql).toMatch(/^update "reviews"/);
  });

  it("writes nothing for a review that does not exist", async () => {
    state.found = false;
    expect((await call(PATCH, { id, reply: "Hello" })).status).toBe(404);
    expect(writes()).toHaveLength(0);
  });

  it("deletes only that review and its reply", async () => {
    expect((await call(DELETE, { id })).status).toBe(200);
    expect(writes().map((q) => q.params)).toEqual([[`review.reply.${id}`], [id]]);
  });
});
