import type { getDb } from "@dec-walls/db/client";
import { customers, orders } from "@dec-walls/db/schema";
import { eq, sql } from "drizzle-orm";

/** Customers with their order count, total and the city of their latest order. Add where, order and limit. */
export function selectCustomers(db: NonNullable<ReturnType<typeof getDb>>) {
  return db
    .select({
      id: customers.id,
      email: customers.email,
      fullName: customers.fullName,
      phone: customers.phone,
      city: sql<string | null>`(
        select oa.city from order_addresses oa join orders o on o.id = oa.order_id
        where o.customer_id = ${customers.id}
        order by o.created_at desc
        limit 1
      )`,
      createdAt: customers.createdAt,
      orderCount: sql<number>`count(${orders.id})`.mapWith(Number),
      totalSpent: sql<number>`coalesce(sum(${orders.totalAmount}::numeric), 0)`.mapWith(Number),
    })
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .groupBy(customers.id)
    .$dynamic();
}
