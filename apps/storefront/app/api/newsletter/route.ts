import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { getDb } from "@dec-walls/db/client";
import { newsletterSubscribers } from "@dec-walls/db/schema";

// The table accepts lower-case, trimmed addresses up to 320 characters, from these three forms
// ("popup" needs migration 20261223000100 on the database).
const input = z.object({
  email: z.string().trim().toLowerCase().max(320).pipe(z.email()),
  source: z.enum(["home", "footer", "popup"]),
});

/** POST /api/newsletter — adds an address to the list. Already being on it counts as success. */
export async function POST(req: NextRequest) {
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Could not subscribe you. Try again later." }, { status: 503 });

  try {
    const { email, source } = parsed.data;
    const [existing] = await db
      .select({ id: newsletterSubscribers.id })
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email))
      .limit(1);
    if (!existing) await db.insert(newsletterSubscribers).values({ email, source }).onConflictDoNothing();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[newsletter]", err);
    return NextResponse.json({ error: "Could not subscribe you. Try again later." }, { status: 500 });
  }
}
