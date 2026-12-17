import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { guardAdmin } from "../../_guard";
import { errorResponse } from "../../_respond";
import { applyTagAction, tagActionSchema } from "../_sale";

/** POST /api/admin/products/tags — sale and New tags for some products or a whole collection. */
export async function POST(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    const updated = await applyTagAction(db, tagActionSchema.parse(await req.json()));
    revalidatePath("/", "layout");
    return NextResponse.json({ data: { updated } });
  } catch (err) {
    return errorResponse(err);
  }
}
