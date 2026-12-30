"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { priceParam } from "@/lib/collection-page";

/**
 * Reads a price link such as ?max=2499 in the browser, so the collection page itself can be prepared
 * in advance and opens at once. Renders nothing.
 */
export function PriceFromAddress({ onPrices }: { onPrices: (min: number | null, max: number | null) => void }) {
  const params = useSearchParams();
  const min = priceParam(params.get("min") ?? undefined);
  const max = priceParam(params.get("max") ?? undefined);
  useEffect(() => onPrices(min, max), [min, max, onPrices]);
  return null;
}
