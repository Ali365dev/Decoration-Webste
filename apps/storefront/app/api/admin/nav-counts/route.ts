import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { sql } from "drizzle-orm";
import { guardAdmin } from "../_guard";

/**
 * GET /api/admin/nav-counts — the numbers the dashboard sidebar shows next to work that is waiting:
 * orders to confirm, reviews to approve, and non-COD payments still to verify. One read-only query.
 */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    const result = await db.execute(sql`
      SELECT
        (SELECT count(*) FROM orders WHERE status = 'pending') AS pending_orders,
        (SELECT count(*) FROM reviews WHERE is_approved = 0) AS reviews_waiting,
        (SELECT count(*) FROM payments p JOIN orders o ON o.id = p.order_id
          WHERE p.status = 'pending' AND p.method <> 'cod' AND o.status NOT IN ('cancelled', 'refunded', 'returned')) AS payments_to_verify
    `);
    const row = ([...result][0] ?? {}) as Record<string, unknown>;

    return NextResponse.json({
      pendingOrders: Number(row.pending_orders ?? 0),
      reviewsWaiting: Number(row.reviews_waiting ?? 0),
      paymentsToVerify: Number(row.payments_to_verify ?? 0),
    });
  } catch (err) {
    console.error("[admin/nav-counts]", err);
    return NextResponse.json({ error: "Could not load counts" }, { status: 500 });
  }
}
