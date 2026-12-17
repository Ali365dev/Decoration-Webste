import { NextResponse } from "next/server";
import { loadPublicPaymentConfig } from "../_load-config";

export async function GET() {
  return NextResponse.json(await loadPublicPaymentConfig());
}
