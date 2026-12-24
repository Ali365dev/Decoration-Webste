// Promises repeated across the product, cart and checkout pages. Change them here only.
/** Working days (Monday to Saturday) from the day after the order. The product page turns these into dates. */
export const DELIVERY_MIN_DAYS = 3;
export const DELIVERY_MAX_DAYS = 5;
export const DELIVERY_TIME = `${DELIVERY_MIN_DAYS}–${DELIVERY_MAX_DAYS} working days`;
/** Matches the return policy page. */
export const RETURN_WINDOW_DAYS = 14;

/** The shop's WhatsApp number. NEXT_PUBLIC_WHATSAPP_NUMBER overrides it without a code change. */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "0300 0606662";

/** A WhatsApp chat link with the message filled in, or null when the number is missing or unusable. */
export function whatsappLink(number: string | undefined, message: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "92");
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
