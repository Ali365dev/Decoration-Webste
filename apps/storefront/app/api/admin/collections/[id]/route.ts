import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { collections } from "@dec-walls/db/schema";
import { eq } from "drizzle-orm";
import { guardAdmin } from "../../_guard";
import { errorResponse } from "../../_respond";
import { collectionInputSchema } from "../_collection-input";
import { updateCollection } from "../_collection-save";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    const { id } = await params;
    const updated = await updateCollection(db, id, collectionInputSchema.parse(await req.json()));
    if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
    revalidatePath("/", "layout");
    return NextResponse.json({ data: updated });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    const { id } = await params;
    const [deleted] = await db
      .delete(collections)
      .where(eq(collections.id, id))
      .returning({ id: collections.id });
    if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
    revalidatePath("/", "layout");
    return NextResponse.json({ data: deleted });
  } catch (err) {
    return errorResponse(err);
  }
}
