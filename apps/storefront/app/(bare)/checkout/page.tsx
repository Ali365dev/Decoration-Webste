import type { Metadata } from "next";
import { loadPublicPaymentConfig } from "@/app/api/payments/_load-config";
import { loadCheckoutPrefill } from "@/lib/checkout-prefill";
import { CheckoutClient } from "./checkout-client";

export const metadata: Metadata = { title: "Checkout" };

// Payment methods and the customer's saved details must be current on every visit.
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [paymentConfig, prefill] = await Promise.all([loadPublicPaymentConfig(), loadCheckoutPrefill()]);
  return <CheckoutClient paymentConfig={paymentConfig} prefill={prefill} />;
}
