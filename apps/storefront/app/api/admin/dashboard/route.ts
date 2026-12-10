import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { sql } from "drizzle-orm";
import { guardAdmin } from "../_guard";

// Everything the admin home dashboard shows, in one read-only call. Days are counted in
// Pakistan time. Revenue leaves out cancelled and refunded orders.

// A fixed literal, not a bound parameter: through the Supabase transaction pooler, queries that bind the
// same untyped value many times could stall mid-protocol and hold a pool connection indefinitely.
const TZ = sql.raw("'Asia/Karachi'");
const COUNTS = sql`o.status NOT IN ('cancelled', 'refunded')`;

type Row = Record<string, unknown>;
const num = (v: unknown) => Number(v ?? 0) || 0;

/** Timestamps can arrive as Date or as Postgres text ("2026-11-27 10:02:11.38+00"), which Date cannot parse. */
const iso = (v: unknown) => {
  if (v instanceof Date) return v.toISOString();
  const text = String(v ?? "").replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00");
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString();
};

/** Runs the queries a few at a time so the dashboard never takes the whole connection pool from the shop. */
/** Gives up on a query after a few seconds instead of letting the admin page hang. */
function withTimeout<T>(p: Promise<T>, ms = 15_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Dashboard query timed out")), ms);
    p.then(v => { clearTimeout(t); resolve(v); }, e => { clearTimeout(t); reject(e); });
  });
}

async function limited<T>(tasks: (() => Promise<T>)[], size = 3): Promise<T[]> {
  const out: T[] = new Array(tasks.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, tasks.length) }, async () => {
      while (next < tasks.length) {
        const i = next++;
        out[i] = await withTimeout(tasks[i]());
      }
    }),
  );
  return out;
}

// Several admins (or tabs) refreshing at once share one answer for a few seconds.
const CACHE_MS = 15_000;
let cache: { at: number; body: unknown } | null = null;

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  try {
    return await build();
  } catch (err) {
    console.error("[admin/dashboard]", err);
    return NextResponse.json({ error: "Could not load dashboard figures" }, { status: 500 });
  }
}

async function build() {

  if (cache && Date.now() - cache.at < CACHE_MS) return NextResponse.json(cache.body);

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const rows = async <T extends Row>(query: ReturnType<typeof sql>) => [...(await db.execute<T>(query))] as T[];

  const [
    [periods],
    statusRows,
    dailyRows,
    weekRows,
    cityRows,
    paymentRows,
    productRows,
    recentRows,
    activityRows,
    stockRows,
    [totals],
  ] = await limited<Row[]>([
    () => rows(sql`
      WITH now_pk AS (SELECT (now() AT TIME ZONE ${TZ})::date AS today)
      SELECT
        count(*) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date = today) AS today_orders,
        coalesce(sum(o.total_amount) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date = today AND ${COUNTS}), 0) AS today_revenue,
        count(*) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date > today - 30) AS orders_30,
        count(*) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date <= today - 30 AND (o.created_at AT TIME ZONE ${TZ})::date > today - 60) AS orders_prev_30,
        coalesce(sum(o.total_amount) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date > today - 30 AND ${COUNTS}), 0) AS revenue_30,
        coalesce(sum(o.total_amount) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date <= today - 30 AND (o.created_at AT TIME ZONE ${TZ})::date > today - 60 AND ${COUNTS}), 0) AS revenue_prev_30,
        count(*) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date > today - 30 AND ${COUNTS}) AS counted_30,
        count(*) FILTER (WHERE (o.created_at AT TIME ZONE ${TZ})::date <= today - 30 AND (o.created_at AT TIME ZONE ${TZ})::date > today - 60 AND ${COUNTS}) AS counted_prev_30,
        coalesce(sum(o.total_amount) FILTER (WHERE ${COUNTS}), 0) AS revenue_all
      FROM orders o, now_pk`),
    () => rows(sql`SELECT status::text AS status, count(*) AS n FROM orders GROUP BY status`),
    () => rows(sql`
      WITH days AS (
        SELECT generate_series((now() AT TIME ZONE ${TZ})::date - 29, (now() AT TIME ZONE ${TZ})::date, interval '1 day')::date AS day
      )
      SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
        count(o.id) AS orders,
        coalesce(sum(o.total_amount) FILTER (WHERE ${COUNTS}), 0) AS revenue
      FROM days d
      LEFT JOIN orders o ON (o.created_at AT TIME ZONE ${TZ})::date = d.day
      GROUP BY d.day ORDER BY d.day`),
    // Orders per weekday (Mon = 1) for this week and last week.
    () => rows(sql`
      WITH bounds AS (SELECT date_trunc('week', now() AT TIME ZONE ${TZ})::date AS this_monday)
      SELECT
        CASE WHEN (o.created_at AT TIME ZONE ${TZ})::date >= this_monday THEN 'this' ELSE 'last' END AS week,
        extract(isodow FROM o.created_at AT TIME ZONE ${TZ})::int AS dow,
        count(*) AS orders,
        coalesce(sum(o.total_amount) FILTER (WHERE ${COUNTS}), 0) AS revenue
      FROM orders o, bounds
      WHERE (o.created_at AT TIME ZONE ${TZ})::date >= this_monday - 7
      GROUP BY 1, 2`),
    () => rows(sql`
      SELECT initcap(trim(a.city)) AS city, count(DISTINCT o.id) AS orders, coalesce(sum(o.total_amount), 0) AS revenue
      FROM orders o
      JOIN order_addresses a ON a.order_id = o.id AND a.type = 'shipping'
      WHERE ${COUNTS} AND trim(a.city) <> ''
      GROUP BY 1 ORDER BY revenue DESC LIMIT 6`),
    () => rows(sql`
      SELECT p.method, count(DISTINCT o.id) AS orders, coalesce(sum(o.total_amount), 0) AS revenue
      FROM orders o
      JOIN LATERAL (SELECT method FROM payments WHERE order_id = o.id ORDER BY created_at LIMIT 1) p ON true
      WHERE ${COUNTS}
      GROUP BY p.method ORDER BY orders DESC`),
    () => rows(sql`
      SELECT oi.title, max(oi.image_url) AS image_url, sum(oi.quantity) AS quantity,
        sum(oi.quantity * oi.unit_price_amount) AS revenue
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE ${COUNTS} AND o.created_at > now() - interval '90 days'
      GROUP BY oi.title ORDER BY revenue DESC LIMIT 8`),
    () => rows(sql`
      SELECT o.id, o.number, o.status::text AS status, o.total_amount, o.created_at,
        coalesce(nullif(o.contact_name, ''), a.full_name, o.email) AS name, o.email, a.city,
        (SELECT method FROM payments WHERE order_id = o.id ORDER BY created_at LIMIT 1) AS method,
        (SELECT coalesce(sum(quantity), 0) FROM order_items WHERE order_id = o.id) AS items
      FROM orders o
      LEFT JOIN order_addresses a ON a.order_id = o.id AND a.type = 'shipping'
      ORDER BY o.created_at DESC LIMIT 8`),
    () => rows(sql`
      SELECT h.id, h.kind, h.from_status, h.to_status, h.note, h.created_at, o.id AS order_id, o.number, o.total_amount
      FROM order_status_history h JOIN orders o ON o.id = h.order_id
      ORDER BY h.created_at DESC LIMIT 6`),
    () => rows(sql`
      SELECT p.name AS title, v.title AS variant, v.sku, v.inventory_quantity AS quantity,
        count(*) OVER () AS total_low, count(*) FILTER (WHERE v.inventory_quantity <= 0) OVER () AS total_out
      FROM product_variants v JOIN products p ON p.id = v.product_id
      WHERE v.is_active AND p.status = 'published' AND v.inventory_quantity <= 5
      ORDER BY v.inventory_quantity ASC, p.name LIMIT 6`),
    () => rows(sql`
      SELECT
        (SELECT count(*) FROM orders) AS orders,
        (SELECT count(*) FROM customers) AS customers,
        (SELECT count(*) FROM customers WHERE created_at > now() - interval '30 days') AS new_customers_30,
        (SELECT count(*) FROM customers WHERE created_at <= now() - interval '30 days' AND created_at > now() - interval '60 days') AS new_customers_prev_30,
        (SELECT count(*) FROM products) AS products,
        (SELECT count(*) FROM products WHERE status = 'published') AS published_products,
        (SELECT count(*) FROM reviews WHERE is_approved = 0) AS reviews_waiting`),
  ]);

  const status: Record<string, number> = { pending: 0, paid: 0, fulfilled: 0, cancelled: 0, refunded: 0 };
  for (const r of statusRows) status[String(r.status)] = num(r.n);

  const week = { this: Array(7).fill(0), last: Array(7).fill(0), thisRevenue: 0, lastRevenue: 0 };
  for (const r of weekRows) {
    const key = r.week === "this" ? "this" : "last";
    week[key][num(r.dow) - 1] = num(r.orders);
    if (key === "this") week.thisRevenue += num(r.revenue);
    else week.lastRevenue += num(r.revenue);
  }

  const counted30 = num(periods?.counted_30);
  const countedPrev = num(periods?.counted_prev_30);

  const body = {
    generatedAt: new Date().toISOString(),
    today: { orders: num(periods?.today_orders), revenue: num(periods?.today_revenue) },
    last30: {
      orders: num(periods?.orders_30),
      prevOrders: num(periods?.orders_prev_30),
      revenue: num(periods?.revenue_30),
      prevRevenue: num(periods?.revenue_prev_30),
      aov: counted30 ? num(periods?.revenue_30) / counted30 : 0,
      prevAov: countedPrev ? num(periods?.revenue_prev_30) / countedPrev : 0,
      newCustomers: num(totals?.new_customers_30),
      prevNewCustomers: num(totals?.new_customers_prev_30),
    },
    totals: {
      orders: num(totals?.orders),
      revenue: num(periods?.revenue_all),
      customers: num(totals?.customers),
      products: num(totals?.products),
      publishedProducts: num(totals?.published_products),
      reviewsWaiting: num(totals?.reviews_waiting),
    },
    status,
    daily: dailyRows.map((r) => ({ day: String(r.day), orders: num(r.orders), revenue: num(r.revenue) })),
    week,
    cities: cityRows.map((r) => ({ city: String(r.city), orders: num(r.orders), revenue: num(r.revenue) })),
    payments: paymentRows.map((r) => ({ method: String(r.method), orders: num(r.orders), revenue: num(r.revenue) })),
    topProducts: productRows.map((r) => ({
      title: String(r.title),
      imageUrl: (r.image_url as string | null) ?? null,
      quantity: num(r.quantity),
      revenue: num(r.revenue),
    })),
    recentOrders: recentRows.map((r) => ({
      id: String(r.id),
      number: String(r.number),
      status: String(r.status),
      total: num(r.total_amount),
      createdAt: iso(r.created_at),
      name: String(r.name ?? ""),
      email: String(r.email ?? ""),
      city: (r.city as string | null) ?? null,
      method: (r.method as string | null) ?? null,
      items: num(r.items),
    })),
    activity: activityRows.map((r) => ({
      id: String(r.id),
      kind: String(r.kind),
      fromStatus: (r.from_status as string | null) ?? null,
      toStatus: String(r.to_status),
      note: (r.note as string | null) ?? null,
      createdAt: iso(r.created_at),
      orderId: String(r.order_id),
      number: String(r.number),
      total: num(r.total_amount),
    })),
    lowStockCount: num(stockRows[0]?.total_low),
    outOfStockCount: num(stockRows[0]?.total_out),
    lowStock: stockRows.map((r) => ({
      title: String(r.title),
      variant: String(r.variant ?? ""),
      sku: String(r.sku ?? ""),
      quantity: num(r.quantity),
    })),
  };
  cache = { at: Date.now(), body };
  return NextResponse.json(body);
}
