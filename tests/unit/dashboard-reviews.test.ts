import { afterEach, describe, expect, it, vi } from "vitest";
import axios from "../../apps/dashboard/node_modules/axios";
import { getReviews, replyToReview } from "../../apps/dashboard/src/services/reviews.js";
import { REVIEW_REPLY_MAX, replyKey, replyText, reviewPatch } from "../../packages/domain/src/catalog/reviews";
import { shownMethods } from "../../apps/storefront/lib/payment-config";

const id = "3f2b8c1e-9a4d-4b6e-8f10-2c3d4e5f6a7b";
afterEach(() => vi.restoreAllMocks());

describe("dashboard reviews", () => {
  it("sends a reply to the shop instead of only saying it was saved", async () => {
    const patch = vi.spyOn(axios, "patch").mockResolvedValue({ data: { data: { id, reply: "Thank you" } } });
    await replyToReview(id, "Thank you");
    expect(patch).toHaveBeenCalledWith("/api/admin/reviews/", { id, reply: "Thank you" });
  });

  it("fails when the reply could not be saved", async () => {
    vi.spyOn(axios, "patch").mockRejectedValue(new Error("500"));
    await expect(replyToReview(id, "Thank you")).rejects.toThrow();
  });

  it("keeps the review's title, text and saved reply apart", async () => {
    vi.spyOn(axios, "get").mockResolvedValue({ data: { data: [{ id, title: "Lovely", body: "Great frame", reply: "Thank you", status: "approved" }] } });
    expect((await getReviews()).reviews[0]).toMatchObject({ title: "Lovely", comment: "Great frame", adminReply: "Thank you" });
  });
});

describe("what a review change may contain", () => {
  it("accepts a status or a reply, and an empty reply to remove one", () => {
    expect(reviewPatch.parse({ id, status: "approved" })).toEqual({ id, status: "approved" });
    expect(reviewPatch.parse({ id, reply: "  Thank you " })).toEqual({ id, reply: "Thank you" });
    expect(reviewPatch.parse({ id, reply: "" })).toEqual({ id, reply: "" });
  });
  it("rejects nothing to do, an unknown status and a reply that is too long", () => {
    expect(reviewPatch.safeParse({ id }).success).toBe(false);
    expect(reviewPatch.safeParse({ id, status: "hidden" }).success).toBe(false);
    expect(reviewPatch.safeParse({ id, reply: "x".repeat(REVIEW_REPLY_MAX + 1) }).success).toBe(false);
  });
  it("reads only a real saved reply", () => {
    expect(replyKey(id)).toBe(`review.reply.${id}`);
    expect(replyText({ text: "Thank you" })).toBe("Thank you");
    for (const bad of [null, undefined, {}, { text: "" }, { text: 5 }]) expect(replyText(bad)).toBeNull();
  });
});

describe("payment labels", () => {
  it("say which methods customers really see", () => {
    expect(
      shownMethods({
        cod: { enabled: true },
        bank: { enabled: true, accountNumber: "02601-0101010-7" },
        jazzcash: { enabled: true, mobileNumber: "0311 9998877" },
        easypaisa: { enabled: false, mobileNumber: "0311 9998877" },
      }),
    ).toEqual({ cod: true, bank: false, jazzcash: true, easypaisa: false });
  });
});
