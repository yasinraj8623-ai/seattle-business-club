"use client";

import { useMemo, useSyncExternalStore } from "react";

// The cart lives in the visitor's browser. It only holds ids and quantities; prices come from the server.
export type CartLine = { variantId: string; quantity: number };

const KEY = "sbc_cart";
const EVENT = "sbc-cart";

function read() {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): CartLine[] {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list)
      ? list.filter((l) => typeof l?.variantId === "string" && Number.isInteger(l.quantity) && l.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // storage blocked: the cart just won't persist
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setQuantity(variantId: string, quantity: number) {
  const lines = parse(read());
  const next = Math.min(20, quantity);
  if (next <= 0) return write(lines.filter((l) => l.variantId !== variantId));
  if (lines.some((l) => l.variantId === variantId)) {
    return write(lines.map((l) => (l.variantId === variantId ? { ...l, quantity: next } : l)));
  }
  write([...lines, { variantId, quantity: next }]);
}

export const addToCart = (variantId: string) =>
  setQuantity(variantId, (parse(read()).find((l) => l.variantId === variantId)?.quantity ?? 0) + 1);

export const clearCart = () => write([]);

export function useCart() {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  return useMemo(() => parse(raw), [raw]);
}
