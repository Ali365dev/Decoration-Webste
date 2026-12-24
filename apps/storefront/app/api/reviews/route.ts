import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { getDb } from "@dec-walls/db/client";
import { customers, products, reviews } from "@dec-walls/db/schema";
import { REVIEW_PENDING, reviewInput } from "@dec-walls/domain/catalog/reviews";
import { resolveCustomerId } from "@/app/api/checkout/_checkout-customer";
import { getSignedInUser } from "@/lib/customer-session";

const NO_STORE = { "Cache-Control": "no-store" };
const productIdParam = z.uuid();

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * GET /api/reviews?productId=… — what the review form should offer this visitor:
 * whether they are signed in and whether they already reviewed the product.
 */
export async function GET(req: NextRequest) {
  const productId = productIdParam.safeParse(req.nextUrl.searchParams.get("productId"));
  if (!productId.success) return reply({ error: "Unknown product" }, 400);

  const user = await getSignedInUser().catch(() => null);
  if (!user) return reply({ signedIn: false, alreadyReviewed: false });

  const db = getDb();
  if (!db) return reply({ signedIn: true, alreadyReviewed: false });
  try {
    // Read only: a customer row is created or linked when they send a review, not here.
    const [customer] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.authUserId, user.id))
      .limit(1);
    const alreadyReviewed = customer ? await hasReviewed(customer.id, productId.data) : false;
    return reply({ signedIn: true, alreadyReviewed });
  } catch (err) {
    console.error("[reviews:get]", err);
    return reply({ signedIn: true, alreadyReviewed: false });
  }
}

/**
 * POST /api/reviews — a signed-in customer reviews a published product, once.
 * The review waits for approval in the dashboard before it appears on the product page.
 */
export async function POST(req: NextRequest) {
  const user = await getSignedInUser().catch(() => null);
  if (!user) return reply({ error: "Sign in to write a review." }, 401);

  const parsed = reviewInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return reply({ error: "Check the highlighted fields.", fieldErrors }, 400);
  }

  const db = getDb();
  if (!db) return reply({ error: "Reviews are not available right now. Try again later." }, 503);

  try {
    const { productId, rating, title, body } = parsed.data;
    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.status, "published")))
      .limit(1);
    if (!product) return reply({ error: "This product is no longer available." }, 404);

    const customerId = await resolveCustomerId(db, user, { email: user.email, fullName: user.fullName ?? "", phone: "" });
    if (!customerId) return reply({ error: "We could not find your account. Sign in again and retry." }, 409);

    if (await hasReviewed(customerId, productId)) {
      return reply({ error: "You have already reviewed this product." }, 409);
    }

    await db.insert(reviews).values({
      productId,
      customerId,
      rating,
      title: title || null,
      body,
      isApproved: REVIEW_PENDING,
    });
    return reply({ ok: true }, 201);
  } catch (err) {
    console.error("[reviews:post]", err);
    return reply({ error: "Could not send your review. Try again later." }, 500);
  }
}

async function hasReviewed(customerId: string, productId: string) {
  const db = getDb();
  if (!db) return false;
  const [row] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(and(eq(reviews.customerId, customerId), eq(reviews.productId, productId)))
    .limit(1);
  return Boolean(row);
}
