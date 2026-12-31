import { eq } from "drizzle-orm";
import { getDb } from "@dec-walls/db/client";
import { contentBlocks } from "@dec-walls/db/schema";
import { PAYMENT_CONFIG_KEY, PAYMENT_METHODS, PAYMENT_NAMES, isMethodAvailable, publicPaymentConfig, type PaymentConfig } from "../../../lib/payment-config";

// Vercel always builds for production, so dummy accounts can never reach the live shop.
const OPTIONS = { testAccounts: process.env.NODE_ENV === "development" };

/** The payment methods shoppers may use. If the settings cannot be read, only cash on delivery. */
export async function loadPublicPaymentConfig(): Promise<PaymentConfig> {
  try {
    const db = getDb();
    if (db) {
      const [row] = await db
        .select({ data: contentBlocks.data })
        .from(contentBlocks)
        .where(eq(contentBlocks.key, PAYMENT_CONFIG_KEY));
      return publicPaymentConfig(row?.data, OPTIONS);
    }
  } catch (err) {
    console.error("[payments] settings could not be read", err instanceof Error ? err.message : err);
  }
  return publicPaymentConfig(null);
}

/** Names of the payment methods checkout offers, for the footer. */
export async function loadPaymentNames(): Promise<string[]> {
  const config = await loadPublicPaymentConfig();
  return PAYMENT_METHODS.filter((method) => isMethodAvailable(config, method)).map((method) => PAYMENT_NAMES[method]);
}
