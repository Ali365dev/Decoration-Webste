"use client";

import { useSyncExternalStore } from "react";
import { DELIVERY_MAX_DAYS, DELIVERY_MIN_DAYS, DELIVERY_TIME } from "@/lib/store-facts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's calendar date in Pakistan, as a UTC midnight, whatever the visitor's own time zone. */
function todayInPakistan(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(Date.UTC(get("year"), get("month") - 1, get("day")));
}

/** The date `days` working days after `from`. Couriers deliver Monday to Saturday, so Sundays are skipped. */
function addWorkingDays(from: Date, days: number): Date {
  let date = from;
  let left = days;
  while (left > 0) {
    date = new Date(date.getTime() + DAY_MS);
    if (date.getUTCDay() !== 0) left -= 1;
  }
  return date;
}

const format = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

/** "Mon 28 Dec – Wed 30 Dec": the first and last day of the delivery promise, counted from today in Pakistan. */
function estimate(): string {
  const today = todayInPakistan(new Date());
  const first = format.format(addWorkingDays(today, DELIVERY_MIN_DAYS));
  const last = format.format(addWorkingDays(today, DELIVERY_MAX_DAYS));
  return first === last ? first : `${first} – ${last}`;
}

const subscribe = () => () => {};

/**
 * "Order today, estimated arrival Mon 28 Dec – Wed 30 Dec". The server and hydration render the plain promise, so the
 * page never hydrates with a date from the wrong day. Public holidays are not counted, hence "estimated".
 */
export function DeliveryEstimate() {
  // null on the server and during hydration; the browser's own date afterwards.
  const range = useSyncExternalStore<string | null>(subscribe, estimate, () => null);

  if (!range) return <span>{DELIVERY_TIME}</span>;
  return (
    <span>
      Order today, estimated arrival <strong style={{ fontWeight: 500, color: "#111" }}>{range}</strong>
    </span>
  );
}
