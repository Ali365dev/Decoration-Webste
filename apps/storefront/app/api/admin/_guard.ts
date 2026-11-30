import { NextRequest, NextResponse } from "next/server";

export function guardAdmin(req: NextRequest): NextResponse | null {
  const key = process.env.ADMIN_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "ADMIN_API_KEY not configured" }, { status: 503 });
  }
  if (req.headers.get("x-admin-key") !== key) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}
