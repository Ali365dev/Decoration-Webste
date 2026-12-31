import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axios from "../../apps/dashboard/node_modules/axios";
import { setSessionToken, startSession } from "../../apps/dashboard/src/lib/admin-session.js";

const onSignedOut = vi.fn();
let stop: () => void;
let stored: string | null;

/** Answers without a network, and reports the Authorization header that was sent. */
const answer = (status = 200, data: unknown = {}) => async (config: { headers: Record<string, string> }) => {
  const response = { status, data, headers: {}, config, statusText: "", sent: config.headers.Authorization };
  if (status >= 400) throw Object.assign(new Error("refused"), { response });
  return response;
};
const get = (url: string, adapter = answer()) => axios.get(url, { adapter } as never) as unknown as Promise<{ sent?: string }>;

beforeEach(() => {
  stored = null;
  vi.stubGlobal("window", { localStorage: { getItem: () => stored } });
  setSessionToken(null);
  onSignedOut.mockReset();
  stop = startSession(onSignedOut);
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

describe("dashboard session", () => {
  it("sends the remembered sign-in, or the one kept for this tab", async () => {
    stored = "remembered";
    expect((await get("/api/admin/orders")).sent).toBe("Bearer remembered");
    stored = null;
    setSessionToken("this-tab");
    expect((await get("/api/admin/orders")).sent).toBe("Bearer this-tab");
  });

  it("never sends the sign-in to other addresses", async () => {
    setSessionToken("secret");
    expect((await get("https://api.example.com/api/admin/x")).sent).toBeUndefined();
  });

  it("signs out only when the sign-in has ended", async () => {
    await expect(get("/api/admin/orders", answer(401, { error: "Unauthorized" }))).rejects.toThrow();
    expect(onSignedOut).not.toHaveBeenCalled();
    await expect(get("/api/admin/orders", answer(401, { code: "signin_required" }))).rejects.toThrow();
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
});
