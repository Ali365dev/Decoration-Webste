import { describe, expect, it } from "vitest";
import { ratingSummary, reviewInput, reviewerName } from "@dec-walls/domain/catalog/reviews";

const id = "3f2b8c1e-9a4d-4b6e-8f10-2c3d4e5f6a7b";

describe("reviewerName", () => {
  it("shows first name and last initial only", () => {
    expect(reviewerName("ayesha khan")).toBe("Ayesha K.");
    expect(reviewerName("  Ali   Raza  Malik ")).toBe("Ali M.");
  });
  it("handles one name or none", () => {
    expect(reviewerName("Sana")).toBe("Sana");
    expect(reviewerName(null)).toBe("Customer");
    expect(reviewerName("   ")).toBe("Customer");
  });
});

describe("ratingSummary", () => {
  it("averages to one decimal and counts each star", () => {
    const s = ratingSummary([{ rating: 5 }, { rating: 4 }, { rating: 4 }]);
    expect(s.average).toBe(4.3);
    expect(s.count).toBe(3);
    expect(s.byStars).toEqual([0, 0, 0, 2, 1]);
  });
  it("ignores ratings outside 1 to 5 and handles none", () => {
    expect(ratingSummary([{ rating: 0 }, { rating: 6 }, { rating: 3.5 }])).toEqual({ average: 0, count: 0, byStars: [0, 0, 0, 0, 0] });
  });
});

describe("reviewInput", () => {
  const ok = { productId: id, rating: 5, title: " Lovely ", body: "  Great quality frame.  " };
  it("accepts a valid review and trims text", () => {
    const r = reviewInput.parse(ok);
    expect(r).toEqual({ productId: id, rating: 5, title: "Lovely", body: "Great quality frame." });
  });
  it("makes the title optional", () => {
    expect(reviewInput.parse({ productId: id, rating: 3, body: "Nice enough piece." }).title).toBe("");
  });
  it("rejects bad ratings, short or long text and unknown products", () => {
    expect(reviewInput.safeParse({ ...ok, rating: 0 }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, rating: 6 }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, rating: 4.5 }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, body: "short" }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, body: "x".repeat(2001) }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, title: "x".repeat(121) }).success).toBe(false);
    expect(reviewInput.safeParse({ ...ok, productId: "abc" }).success).toBe(false);
  });
});
