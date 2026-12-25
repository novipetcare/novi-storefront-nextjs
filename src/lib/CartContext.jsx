"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { trackAddToCart } from "./gtag.js";

const CartContext = createContext(null);
const STORAGE_KEY = "novi_cart";

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Cart is loaded from localStorage only after mount — avoids a
  // server/client mismatch (the server has no localStorage to read).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setItems(JSON.parse(saved));
    } catch {
      // ignore corrupted cart data
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  function addItem(product, qty = 1) {
    // Fire the GA4 event outside the state updater so it runs once per call
    // (state updaters can run twice in React Strict Mode).
    trackAddToCart(product, qty);
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        // Cap at available stock even when adding to an existing line —
        // prevents a customer clicking "Add to Cart" repeatedly from
        // building a cart quantity the store can't actually fulfill.
        const newQty = Math.min(product.stock ?? Infinity, existing.qty + qty);
        return prev.map((i) => (i.id === product.id ? { ...i, qty: newQty, stock: product.stock } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.images?.[0],
          stock: product.stock,
          qty: Math.min(product.stock ?? Infinity, qty),
        },
      ];
    });
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function updateQty(id, qty) {
    if (qty <= 0) return removeItem(id);
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: Math.min(i.stock ?? Infinity, qty) } : i))
    );
  }

  function clearCart() {
    setItems([]);
  }

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const totalAmount = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQty, clearCart, totalItems, totalAmount, isDrawerOpen, setDrawerOpen }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
