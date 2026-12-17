"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AddonChoice } from "@dec-walls/domain/catalog/addons";
import { MAX_QUANTITY, addLine, parseSlugs, restoreLine, toggleSlug } from "../lib/bag";
import { lineKey, normalizeCart } from "../lib/cart-line";

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  size?: string;
  imageUrl?: string;
  /** Chosen add-ons, labels only. Checkout prices them on the server. */
  addons?: AddonChoice[];
  /** Display only: the add-on part of `price`. */
  addonPrice?: number;
};

type NewItem = Omit<CartItem, "quantity"> & { quantity?: number };

type CartContextValue = {
  /** False until the saved bag has been read, so pages do not flash "empty" first. */
  ready: boolean;
  items: CartItem[];
  /** `replace` sets the line's quantity instead of adding to it, for Buy now. */
  addItem: (item: NewItem, options?: { replace?: boolean }) => void;
  removeItem: (id: string) => void;
  restoreItem: (item: CartItem, index: number) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  /** Lines set aside from the bag, with their size and frame. */
  laterItems: CartItem[];
  saveForLater: (id: string) => void;
  moveToBag: (id: string) => void;
  removeLater: (id: string) => void;
  /** Slugs saved with the heart, newest first. */
  savedSlugs: string[];
  toggleSaved: (slug: string) => void;
  couponCode: string | null;
  setCouponCode: (code: string | null) => void;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const KEYS = {
  bag: "dec-walls-cart",
  later: "dec-walls-later",
  saved: "dec-walls-saved",
  coupon: "dec-walls-coupon",
} as const;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

function readLines(key: string): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(read(key) ?? "[]");
    return Array.isArray(parsed) ? normalizeCart<CartItem>(parsed) : [];
  } catch {
    return [];
  }
}

type Stored = { items: CartItem[]; laterItems: CartItem[]; savedSlugs: string[]; couponCode: string | null };

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [stored, setStored] = useState<Stored>({ items: [], laterItems: [], savedSlugs: [], couponCode: null });
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    const load = () =>
      setStored({
        items: readLines(KEYS.bag),
        laterItems: readLines(KEYS.later),
        savedSlugs: parseSlugs(read(KEYS.saved)),
        couponCode: read(KEYS.coupon) || null,
      });
    load();
    setReady(true);
    // Another tab changed the bag: show the same one here.
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || (Object.values(KEYS) as string[]).includes(event.key)) load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const actions = useMemo(() => {
    const change = (fn: (prev: Stored) => Partial<Stored>) =>
      setStored((prev) => {
        const patch = fn(prev);
        if (patch.items) write(KEYS.bag, JSON.stringify(patch.items));
        if (patch.laterItems) write(KEYS.later, JSON.stringify(patch.laterItems));
        if (patch.savedSlugs) write(KEYS.saved, JSON.stringify(patch.savedSlugs));
        if (patch.couponCode !== undefined) write(KEYS.coupon, patch.couponCode);
        return { ...prev, ...patch };
      });
    const without = (lines: CartItem[], id: string) => lines.filter((i) => i.id !== id);

    return {
      addItem: (item: NewItem, options?: { replace?: boolean }) =>
        change((p) => ({
          items: addLine<CartItem>(p.items, { ...item, id: lineKey(item.slug, item.size, item.addons), quantity: item.quantity ?? 1 }, options),
        })),
      removeItem: (id: string) => change((p) => ({ items: without(p.items, id) })),
      restoreItem: (item: CartItem, index: number) => change((p) => ({ items: restoreLine(p.items, item, index) })),
      updateQuantity: (id: string, quantity: number) =>
        change((p) => ({ items: quantity <= 0 ? without(p.items, id) : p.items.map((i) => (i.id === id ? { ...i, quantity: Math.min(MAX_QUANTITY, quantity) } : i)) })),
      clearCart: () => change(() => ({ items: [], couponCode: null })),
      saveForLater: (id: string) =>
        change((p) => {
          const line = p.items.find((i) => i.id === id);
          return line ? { items: without(p.items, id), laterItems: addLine(p.laterItems, line) } : {};
        }),
      moveToBag: (id: string) =>
        change((p) => {
          const line = p.laterItems.find((i) => i.id === id);
          return line ? { laterItems: without(p.laterItems, id), items: addLine(p.items, line) } : {};
        }),
      removeLater: (id: string) => change((p) => ({ laterItems: without(p.laterItems, id) })),
      toggleSaved: (slug: string) => change((p) => ({ savedSlugs: toggleSlug(p.savedSlugs, slug) })),
      setCouponCode: (couponCode: string | null) => change(() => ({ couponCode })),
    };
  }, []);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const { items } = stored;

  return (
    <CartContext.Provider
      value={{
        ready,
        ...stored,
        ...actions,
        totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
        subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
        isCartOpen,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
