import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { contentBlocks } from "@dec-walls/db/schema";
import { guardAdmin } from "../../_guard";
import { errorResponse } from "../../_respond";
import { shownMethods } from "../../../../../lib/payment-config";

export const PAYMENT_CONFIG_KEY = "site.payment_config";

export type PaymentMethodConfig = {
  enabled: boolean;
  bankName?: string;
  accountTitle?: string;
  accountNumber?: string;
  iban?: string;
  mobileNumber?: string;
  instructions?: string;
};

export type PaymentConfig = {
  bank: PaymentMethodConfig;
  jazzcash: PaymentMethodConfig;
  easypaisa: PaymentMethodConfig;
  cod: PaymentMethodConfig;
};

const DEFAULT_CONFIG: PaymentConfig = {
  bank: {
    enabled: true,
    bankName: "Meezan Bank",
    accountTitle: "Dec Walls Pvt Ltd",
    accountNumber: "02601-0101010-7",
    iban: "PK36MEZN0001260101010107",
    instructions: "Transfer the exact order amount and upload the receipt below.",
  },
  jazzcash: {
    enabled: true,
    accountTitle: "Dec Walls",
    mobileNumber: "0300-1234567",
    instructions: "Send the exact amount to this number and upload the payment screenshot.",
  },
  easypaisa: {
    enabled: true,
    accountTitle: "Dec Walls",
    mobileNumber: "0345-7654321",
    instructions: "Send the exact amount to this number and upload the payment screenshot.",
  },
  cod: { enabled: true },
};

async function readConfig(db: ReturnType<typeof getDb>): Promise<PaymentConfig> {
  const [row] = await db!
    .select({ data: contentBlocks.data })
    .from(contentBlocks)
    .where(eq(contentBlocks.key, PAYMENT_CONFIG_KEY));
  return (row?.data as PaymentConfig | undefined) ?? DEFAULT_CONFIG;
}

export async function GET(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  try {
    const config = await readConfig(db);
    return NextResponse.json({ data: config, shown: shownMethods(config) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  const denied = guardAdmin(req);
  if (denied) return denied;
  const db = getDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    await db
      .insert(contentBlocks)
      .values({ key: PAYMENT_CONFIG_KEY, type: "payment_config", status: "published", data: body })
      .onConflictDoUpdate({ target: contentBlocks.key, set: { data: body, status: "published" } });
    const saved = await readConfig(db);
    return NextResponse.json({ data: saved, shown: shownMethods(saved) });
  } catch (err) {
    return errorResponse(err);
  }
}
