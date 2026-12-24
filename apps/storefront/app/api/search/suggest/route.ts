import { NextRequest, NextResponse } from "next/server";
import { listProducts } from "@dec-walls/domain/catalog";
import type { SearchSuggestion } from "@/lib/search-suggestion";

const LIMIT = 6;

/** GET /api/search/suggest?q=… — up to six published products whose names contain the text, for the header search. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ items: [], total: 0 });

  try {
    const result = await listProducts({ page: 1, pageSize: LIMIT, q });
    const items: SearchSuggestion[] = result.items.map((p) => ({
      slug: p.slug,
      name: p.name,
      price: p.price.amount,
      currency: p.price.currency,
      imageUrl: p.primaryImageUrl,
    }));
    return NextResponse.json(
      { items, total: result.total },
      // Same query, same answer for a minute: typing back and forth does not reach the database each time.
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (err) {
    console.error("[search/suggest]", err);
    return NextResponse.json({ items: [], total: 0 }, { status: 500 });
  }
}
