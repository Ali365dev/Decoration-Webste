"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CmsImage } from "@/components/cms/cms-image";
import { formatRs } from "@/lib/money";
import type { SearchSuggestion } from "@/lib/search-suggestion";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 200;

/**
 * Header search with product suggestions as you type. A combobox: arrows move through the list, Enter opens the
 * highlighted product (or runs the full search), Escape clears the list. Submitting still goes to /search, so it
 * works before the script loads.
 */
export function SearchBox({ icon, onNavigate }: { icon: ReactNode; onNavigate?: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  // Results remember which text they answer, so stale ones never show and "loading" needs no state of its own.
  const [result, setResult] = useState<{ q: string; items: SearchSuggestion[]; total: number } | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const optionId = (i: number) => `${listId}-opt-${i}`;
  const boxRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const ready = trimmed.length >= MIN_CHARS;
  const loading = ready && result?.q !== trimmed;
  const items = ready && !loading ? (result?.items ?? []) : [];
  const total = ready && !loading ? (result?.total ?? 0) : 0;
  // The last row is always "See all results", so it counts as an option too.
  const optionCount = ready ? items.length + 1 : 0;

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        const body = (await res.json()) as { items?: SearchSuggestion[]; total?: number };
        setResult({ q: trimmed, items: body.items ?? [], total: body.total ?? 0 });
        setActive(-1);
      } catch {
        if (!controller.signal.aborted) setResult({ q: trimmed, items: [], total: 0 });
      }
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmed, ready]);

  // A click anywhere outside closes the list but leaves the typed text.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setListOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const go = (href: string) => {
    setListOpen(false);
    onNavigate?.();
    router.push(href);
  };
  const allResultsHref = `/search?q=${encodeURIComponent(trimmed)}`;
  const hrefAt = (i: number) => (i < items.length ? `/products/${items[i].slug}` : allResultsHref);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && optionCount) {
      event.preventDefault();
      setListOpen(true);
      setActive((i) => (i + 1) % optionCount);
    } else if (event.key === "ArrowUp" && optionCount) {
      event.preventDefault();
      setListOpen(true);
      setActive((i) => (i <= 0 ? optionCount - 1 : i - 1));
    } else if (event.key === "Enter" && listOpen && active >= 0) {
      event.preventDefault();
      go(hrefAt(active));
    } else if (event.key === "Escape" && listOpen && ready) {
      // Only swallow Escape while the list is showing, so a second press can still close the search panel.
      event.preventDefault();
      event.stopPropagation();
      setListOpen(false);
      setActive(-1);
    }
  };

  const showList = listOpen && ready;
  const status = !ready
    ? ""
    : loading
      ? "Searching…"
      : items.length
        ? `${total} ${total === 1 ? "product" : "products"} found`
        : `No products match “${trimmed}”`;

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        action="/search"
        role="search"
        className="flex items-center gap-3"
        onSubmit={(event) => {
          if (!trimmed) return event.preventDefault();
          event.preventDefault();
          go(allResultsHref);
        }}
      >
        <input
          name="q"
          autoFocus
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          role="combobox"
          aria-label="I'm looking for…"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          placeholder="I'm looking for…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setListOpen(true);
          }}
          onFocus={() => setListOpen(true)}
          onKeyDown={onKeyDown}
          className="h-[50px] w-full rounded-pill border border-line-soft bg-paper px-5 text-sm text-body outline-none placeholder:text-placeholder [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          aria-label="Search"
          className="inline-flex size-[50px] shrink-0 items-center justify-center rounded-full bg-ink text-white"
        >
          {icon}
        </button>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      <div
        className={`absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-[16px] border border-line-soft bg-paper shadow-[0_18px_48px_rgba(17,17,17,0.12)] ${showList ? "" : "hidden"}`}
      >
        <ul id={listId} role="listbox" aria-label="Product suggestions" className="max-h-[min(420px,60vh)] overflow-y-auto py-2">
          {items.map((item, i) => (
            <li
              key={item.slug}
              id={optionId(i)}
              role="option"
              aria-selected={active === i}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => go(hrefAt(i))}
              onPointerEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-4 px-4 py-2.5 ${active === i ? "bg-[#f4f1ec]" : ""}`}
            >
              <span className="relative size-12 shrink-0 overflow-hidden rounded-[8px] bg-[#efece7]">
                {item.imageUrl ? (
                  <CmsImage src={item.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{item.name}</span>
              <span className="shrink-0 text-[13px] tabular-nums text-[#57534e]">{formatRs(item.price, item.currency)}</span>
            </li>
          ))}
          {!loading && !items.length ? (
            <li className="px-4 py-3 text-[14px] text-[#57534e]" aria-hidden>
              No products match “{trimmed}”.
            </li>
          ) : null}
          <li
            id={optionId(items.length)}
            role="option"
            aria-selected={active === items.length}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => go(allResultsHref)}
            onPointerEnter={() => setActive(items.length)}
            className={`mt-1 cursor-pointer border-t border-line-soft px-4 py-3 text-[13px] font-medium text-ink underline-offset-4 ${active === items.length ? "bg-[#f4f1ec] underline" : ""}`}
          >
            See all results for “{trimmed}”
          </li>
        </ul>
      </div>
    </div>
  );
}
