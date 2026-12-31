import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { customers } from "@dec-walls/db/schema";
import { eq } from "drizzle-orm";
import { guardAdmin } from "../../_guard";
import { mapCustomerRow } from "../../_mappers";
import { errorResponse } from "../../_respond";
import { selectCustomers } from "../_customer-query";

/** GET /api/admin/customers/:id — one customer, in the same shape as the list. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const { id } = await params;
  const isId = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
  try {
    const [row] = isId ? await selectCustomers(db).where(eq(customers.id, id)) : [];
    if (!row) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    return NextResponse.json({ data: mapCustomerRow(row) });
  } catch (err) {
    return errorResponse(err);
  }
}
