"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type CartLine = {
  packageId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string | null;
};

type CartContextValue = {
  items: CartLine[];
  addItem: (item: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (packageId: string, quantity: number) => void;
  removeItem: (packageId: string) => void;
  clear: () => void;
  count: number;
  total: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "stoks-cart-v1";
const EMPTY_CART: CartLine[] = [];
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedItems: CartLine[] = EMPTY_CART;

function emit() {
  listeners.forEach((listener) => listener());
}

function readCart(): CartLine[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    cachedItems = raw ? (JSON.parse(raw) as CartLine[]) : EMPTY_CART;
    return cachedItems;
  } catch {
    cachedRaw = null;
    cachedItems = EMPTY_CART;
    return EMPTY_CART;
  }
}

function writeCart(items: CartLine[]) {
  const raw = JSON.stringify(items);
  localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedItems = items;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerSnapshot() {
  return EMPTY_CART;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, readCart, getServerSnapshot);

  const addItem = useCallback(
    (item: Omit<CartLine, "quantity">, quantity = 1) => {
      const current = readCart();
      const existing = current.find((line) => line.packageId === item.packageId);
      if (existing) {
        writeCart(
          current.map((line) =>
            line.packageId === item.packageId
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          ),
        );
        return;
      }
      writeCart([...current, { ...item, quantity }]);
    },
    [],
  );

  const setQuantity = useCallback((packageId: string, quantity: number) => {
    writeCart(
      readCart()
        .map((line) =>
          line.packageId === packageId ? { ...line, quantity } : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((packageId: string) => {
    writeCart(readCart().filter((line) => line.packageId !== packageId));
  }, []);

  const clear = useCallback(() => {
    writeCart([]);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      addItem,
      setQuantity,
      removeItem,
      clear,
      count: items.reduce((sum, line) => sum + line.quantity, 0),
      total: items.reduce(
        (sum, line) => sum + line.unitPrice * line.quantity,
        0,
      ),
    }),
    [items, addItem, setQuantity, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
