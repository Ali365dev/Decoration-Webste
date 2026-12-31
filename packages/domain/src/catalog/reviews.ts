import { z } from "zod/v4";

/**
 * Review rules shared by the storefront form, its API route and the product page.
 * `reviews.is_approved` holds the moderation state: 0 waiting, 1 shown, -1 rejected.
 */
export const REVIEW_PENDING = 0;
export const REVIEW_APPROVED = 1;
export const REVIEW_REJECTED = -1;

export const REVIEW_TITLE_MAX = 120;
export const REVIEW_BODY_MIN = 10;
export const REVIEW_BODY_MAX = 2000;

export const reviewInput = z.object({
  productId: z.uuid("Unknown product"),
  rating: z.coerce
    .number()
    .int("Choose a rating from 1 to 5 stars")
    .min(1, "Choose a rating from 1 to 5 stars")
    .max(5, "Choose a rating from 1 to 5 stars"),
  title: z.string().trim().max(REVIEW_TITLE_MAX, `Keep the title under ${REVIEW_TITLE_MAX} characters`).default(""),
  body: z
    .string()
    .trim()
    .min(REVIEW_BODY_MIN, `Write at least ${REVIEW_BODY_MIN} characters`)
    .max(REVIEW_BODY_MAX, `Keep the review under ${REVIEW_BODY_MAX} characters`),
});

export type ReviewInput = z.infer<typeof reviewInput>;

export const REVIEW_REPLY_MAX = 1000;

/** What the dashboard may change on a review: its state, the shop's reply, or both. An empty reply removes it. */
export const reviewPatch = z
  .object({
    id: z.uuid("Unknown review"),
    status: z.enum(["approved", "pending", "rejected"]).optional(),
    reply: z.string().trim().max(REVIEW_REPLY_MAX, `Keep the reply under ${REVIEW_REPLY_MAX} characters`).optional(),
  })
  .refine((patch) => patch.status !== undefined || patch.reply !== undefined, "Send a status or a reply");

/** The shop's reply to a review is a `settings` row of its own, holding { text }. */
export const REVIEW_REPLY_PREFIX = "review.reply.";
export const replyKey = (reviewId: string) => `${REVIEW_REPLY_PREFIX}${reviewId}`;

export function replyText(value: unknown): string | null {
  const text = (value as { text?: unknown } | null | undefined)?.text;
  return typeof text === "string" && text ? text : null;
}

/** The name shown on a public review: first name and last initial ("Ayesha K."), never the full name. */
export function reviewerName(fullName: string | null | undefined): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  const first = parts[0]!;
  const last = parts.length > 1 ? parts[parts.length - 1]! : "";
  const firstName = first.charAt(0).toUpperCase() + first.slice(1);
  return last ? `${firstName} ${last.charAt(0).toUpperCase()}.` : firstName;
}

export type RatingSummary = {
  average: number;
  count: number;
  /** How many reviews gave each star count; index 0 is 1 star, index 4 is 5 stars. */
  byStars: [number, number, number, number, number];
};

export function ratingSummary(reviews: { rating: number }[]): RatingSummary {
  const byStars: RatingSummary["byStars"] = [0, 0, 0, 0, 0];
  let total = 0;
  let count = 0;
  for (const { rating } of reviews) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) continue;
    byStars[rating - 1]! += 1;
    total += rating;
    count += 1;
  }
  return { average: count ? Math.round((total / count) * 10) / 10 : 0, count, byStars };
}
