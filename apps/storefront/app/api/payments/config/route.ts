import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { contentBlocks } from "@dec-walls/db/schema";

const PAYMENT_CONFIG_KEY = "site.payment_config";

const DEFAULT_CONFIG = {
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

export async function GET() {
  try {
    const db = getDb();
    if (db) {
      const [row] = await db
        .select({ data: contentBlocks.data })
        .from(contentBlocks)
        .where(eq(contentBlocks.key, PAYMENT_CONFIG_KEY));
      if (row?.data) return NextResponse.json(row.data);
    }
  } catch {}
  return NextResponse.json(DEFAULT_CONFIG);
}
