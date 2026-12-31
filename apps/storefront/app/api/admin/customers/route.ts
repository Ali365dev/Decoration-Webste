import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { customers } from "@dec-walls/db/schema";
import { desc, ilike } from "drizzle-orm";
import { guardAdmin } from "../_guard";
import { mapCustomerRow } from "../_mappers";
import { selectCustomers } from "./_customer-query";

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");

  const rows = await selectCustomers(db)
    .where(q ? ilike(customers.email, `%${q}%`) : undefined)
    .orderBy(desc(customers.createdAt))
    .limit(200);

  return NextResponse.json({
    data: rows.map(mapCustomerRow),
    total: rows.length,
  });
}
