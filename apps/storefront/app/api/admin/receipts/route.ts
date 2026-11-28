import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@dec-walls/auth/supabase";
import { guardAdmin } from "../_guard";

const BUCKET = "receipts";
// Signed URLs are valid for 1 hour — fresh each time the dashboard loads
const EXPIRY_SECONDS = 60 * 60;

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;

  const path = new URL(req.url).searchParams.get("path");
  if (!path) return NextResponse.json({ error: "path required" }, { status: 400 });

  let supabase: ReturnType<typeof createSupabaseServiceClient>;
  try {
    supabase = createSupabaseServiceClient();
  } catch {
    return NextResponse.json({ error: "Storage not configured" }, { status: 503 });
  }

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, EXPIRY_SECONDS);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: error?.message ?? "Could not generate URL" }, { status: 500 });
  }

  return NextResponse.json({ url: data.signedUrl });
}
