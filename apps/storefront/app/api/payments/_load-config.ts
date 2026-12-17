import { eq } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { contentBlocks } from "@dec-walls/db/schema";
import { PAYMENT_CONFIG_KEY, publicPaymentConfig, type PaymentConfig } from "../../../lib/payment-config";

/** The payment methods shoppers may use. If the settings cannot be read, only cash on delivery. */
export async function loadPublicPaymentConfig(): Promise<PaymentConfig> {
  try {
    const db = getDb();
    if (db) {
      const [row] = await db
        .select({ data: contentBlocks.data })
        .from(contentBlocks)
        .where(eq(contentBlocks.key, PAYMENT_CONFIG_KEY));
      return publicPaymentConfig(row?.data);
    }
  } catch (err) {
    console.error("[payments] settings could not be read", err instanceof Error ? err.message : err);
  }
  return publicPaymentConfig(null);
}
