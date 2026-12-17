import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@dec-walls/domain/catalog";

const MAX_SLUGS = 50;

/** Published products for `?slugs=a,b`, in the order asked for, with their sizes and add-ons. */
export async function GET(req: NextRequest) {
  const slugs = [...new Set((req.nextUrl.searchParams.get("slugs") ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, MAX_SLUGS);
  const found = await Promise.all(slugs.map((slug) => getProductBySlug(slug)));
  return NextResponse.json({ items: found.filter((p) => p?.status === "published") });
}
