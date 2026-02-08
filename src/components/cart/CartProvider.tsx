"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";
import type { CartItem } from "@/lib/types";
import { MAX_CART_QUANTITY } from "@/lib/constants";

const CART_KEY = "serenity-cart";
const CART_VERSION = 1;

interface StoredCart {
  version: number;
  items: CartItem[];
}

interface CartState {
  items: CartItem[];
  hydrated: boolean;
}

type CartAction =
  | { type: "HYDRATE"; items: CartItem[] }
  | { type: "ADD"; item: CartItem }
  | { type: "REMOVE"; productId: string }
  | { type: "UPDATE_QTY"; productId: string; quantity: number }
  | { type: "REFRESH"; items: CartItem[] }
  | { type: "CLEAR" };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "HYDRATE":
      return { items: action.items, hydrated: true };
    case "ADD": {
      const existing = state.items.find(
        (i) => i.productId === action.item.productId,
      );
      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            i.productId === action.item.productId
              ? { ...i, quantity: Math.min(i.quantity + action.item.quantity, MAX_CART_QUANTITY) }
              : i,
          ),
        };
      }
      return { ...state, items: [...state.items, { ...action.item, quantity: Math.min(action.item.quantity, MAX_CART_QUANTITY) }] };
    }
    case "REMOVE":
      return {
        ...state,
        items: state.items.filter((i) => i.productId !== action.productId),
      };
    case "UPDATE_QTY": {
      const clamped = Math.min(Math.max(action.quantity, 0), MAX_CART_QUANTITY);
      if (clamped <= 0) {
        return {
          ...state,
          items: state.items.filter((i) => i.productId !== action.productId),
        };
      }
      return {
        ...state,
        items: state.items.map((i) =>
          i.productId === action.productId
            ? { ...i, quantity: clamped }
            : i,
        ),
      };
    }
    case "REFRESH":
      return { ...state, items: action.items };
    case "CLEAR":
      return { ...state, items: [] };
    default:
      return state;
  }
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  refreshCart: () => Promise<string[]>;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    hydrated: false,
  });

  // Hydrate from localStorage on mount (with version check)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as StoredCart;
        if (stored.version === CART_VERSION && Array.isArray(stored.items)) {
          dispatch({ type: "HYDRATE", items: stored.items });
        } else {
          // Schema version mismatch - clear stale cart
          localStorage.removeItem(CART_KEY);
          dispatch({ type: "HYDRATE", items: [] });
        }
      } else {
        dispatch({ type: "HYDRATE", items: [] });
      }
    } catch {
      dispatch({ type: "HYDRATE", items: [] });
    }
  }, []);

  // Persist to localStorage on change (with version)
  useEffect(() => {
    if (state.hydrated) {
      const stored: StoredCart = { version: CART_VERSION, items: state.items };
      localStorage.setItem(CART_KEY, JSON.stringify(stored));
    }
  }, [state.items, state.hydrated]);

  const addItem = useCallback(
    (item: CartItem) => dispatch({ type: "ADD", item }),
    [],
  );
  const removeItem = useCallback(
    (productId: string) => dispatch({ type: "REMOVE", productId }),
    [],
  );
  const updateQuantity = useCallback(
    (productId: string, quantity: number) =>
      dispatch({ type: "UPDATE_QTY", productId, quantity }),
    [],
  );
  const clearCart = useCallback(() => dispatch({ type: "CLEAR" }), []);

  /**
   * Re-fetch product data from API to catch stale prices or deleted products.
   * Returns an array of warning messages (empty if everything is current).
   */
  const refreshCart = useCallback(async (): Promise<string[]> => {
    if (state.items.length === 0) return [];

    const warnings: string[] = [];
    const refreshed: CartItem[] = [];

    for (const item of state.items) {
      try {
        const res = await fetch(`/api/products/${item.slug}`);
        if (!res.ok) {
          warnings.push(`"${item.name}" is no longer available and was removed.`);
          continue;
        }
        const product = await res.json();
        if (!product.stripePriceId) {
          warnings.push(`"${item.name}" is no longer available for purchase and was removed.`);
          continue;
        }
        const priceChanged = product.price !== item.price;
        if (priceChanged) {
          warnings.push(
            `Price for "${item.name}" has changed.`,
          );
        }
        refreshed.push({
          ...item,
          price: product.price,
          name: product.name,
          image: product.images?.[0]?.url ?? item.image,
        });
      } catch {
        // Network error - keep existing item
        refreshed.push(item);
      }
    }

    dispatch({ type: "REFRESH", items: refreshed });
    return warnings;
  }, [state.items]);

  const totalItems = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = state.items.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        addItem,
        removeItem,
        updateQuantity,
        refreshCart,
        clearCart,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
