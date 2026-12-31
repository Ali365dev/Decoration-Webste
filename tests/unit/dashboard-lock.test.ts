import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../../apps/dashboard/src/pages/api/admin/[...path].js";
import { signAdminToken } from "../../apps/dashboard/src/lib/admin-auth";

const SECRET = "test-secret-32-characters-long!!";
const user = { id: "admin", email: "a@b.co", role: "admin" };

function response() {
  const res = { code: 0, body: null as unknown, status: (c: number) => ((res.code = c), res), json: (b: unknown) => ((res.body = b), res), setHeader: () => res };
  return res;
}

async function call(authorization?: string, method = "GET") {
  const res = response();
  const body = { on(event: string, done: () => void) { if (event === "end") done(); } };
  await handler({ method, url: "/api/admin/orders/", query: { path: ["orders"] }, headers: { authorization }, ...body } as never, res as never);
  return res;
}

const shop = vi.fn();

beforeEach(() => {
  vi.stubEnv("ADMIN_API_KEY", "key");
  vi.stubEnv("NEXT_PUBLIC_JWT_SECRET", SECRET);
  shop.mockReset().mockResolvedValue({ status: 200, json: async () => ({ data: [] }) });
  vi.stubGlobal("fetch", shop);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("dashboard data needs a sign-in", () => {
  it.each(["GET", "POST", "PUT", "PATCH", "DELETE"])("refuses %s without a token and never asks the shop", async (method) => {
    const res = await call(undefined, method);
    expect(res.code).toBe(401);
    expect(res.body).toMatchObject({ code: "signin_required" });
    expect(shop).not.toHaveBeenCalled();
  });

  it("refuses a made-up, wrongly signed or expired token", async () => {
    vi.useFakeTimers();
    const old = signAdminToken(user, SECRET);
    vi.advanceTimersByTime(9 * 60 * 60 * 1000);
    for (const token of ["nonsense", signAdminToken(user, "another-secret"), old]) {
      expect((await call(`Bearer ${token}`)).code).toBe(401);
    }
    expect(shop).not.toHaveBeenCalled();
  });

  it("refuses everyone when the signing secret is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_JWT_SECRET", "");
    expect((await call(`Bearer ${signAdminToken(user, SECRET)}`)).code).toBe(503);
    expect(shop).not.toHaveBeenCalled();
  });

  it("passes a signed-in request to the shop with the key", async () => {
    const res = await call(`Bearer ${signAdminToken(user, SECRET)}`);
    expect(res.code).toBe(200);
    expect(shop.mock.calls[0]?.[1].headers["x-admin-key"]).toBe("key");
  });
});
