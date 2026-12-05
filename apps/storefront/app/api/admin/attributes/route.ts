import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@dec-walls/db/client";
import { attributeLibrarySchema, parseAttributeLibrary } from "@dec-walls/domain/catalog/attribute-library";
import { PRODUCT_TYPES } from "@dec-walls/domain/catalog/product-types";
import { guardAdmin } from "../_guard";
import { errorResponse } from "../_respond";
import { loadLibrary, saveLibrary } from "./_library";

/** The attribute library plus the product types it is organised by. */
export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  try {
    return NextResponse.json({ data: await loadLibrary(db), types: Object.values(PRODUCT_TYPES) });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Replaces the lists of the types sent; types left out keep their saved lists. */
export async function PUT(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  try {
    const parsed = attributeLibrarySchema.safeParse(await req.json());
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return NextResponse.json({ error: `${issue?.path.join(".") || "input"}: ${issue?.message ?? "invalid"}` }, { status: 400 });
    }
    const saved = await db.transaction(async (tx) => {
      const current = await loadLibrary(tx);
      const next = parseAttributeLibrary({ ...current, ...parsed.data });
      await saveLibrary(tx, next);
      return next;
    });
    return NextResponse.json({ data: saved });
  } catch (err) {
    return errorResponse(err);
  }
}
