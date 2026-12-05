/** Whether a promo banner should show now: not hidden and not past its end date. */
export function isPromoLive(data: { endsAt?: string; hidden?: boolean }, now: Date = new Date()): boolean {
  if (data.hidden) return false;
  if (!data.endsAt) return true;
  const ends = Date.parse(data.endsAt);
  return Number.isNaN(ends) ? true : now.getTime() <= ends;
}

/** "Ends 15 December", in Pakistan time. */
export function formatPromoEnd(endsAt: string): string {
  const date = new Date(endsAt);
  if (Number.isNaN(date.getTime())) return "";
  return `Ends ${date.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Karachi" })}`;
}
