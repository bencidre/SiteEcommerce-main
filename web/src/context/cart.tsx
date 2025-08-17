"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Produto = {
  id: number | string;
  nome: string;
  valor: number | string | null;
  imagem?: string | null;
  categoria?: { id?: number | string; nome?: string };
};

export type CartItem = Produto & { qty: number };

type CartState = {
  items: CartItem[];
  add: (p: Produto, qty?: number) => void;
  setQty: (id: number | string, qty: number) => void;
  remove: (id: number | string) => void;
  clear: () => void;
  totalQty: number;
  totalPrice: number;
};

const Ctx = createContext<CartState | null>(null);
const STORAGE_KEY = "cart:v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  // carrega do localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {}
  }, []);

  // salva no localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  function add(p: Produto, qty = 1) {
    setItems((curr) => {
      const id = String(p.id);
      const idx = curr.findIndex((i) => String(i.id) === id);
      if (idx >= 0) {
        const copy = [...curr];
        copy[idx] = { ...copy[idx], qty: Math.min(copy[idx].qty + qty, 99) };
        return copy;
      }
      return [...curr, { ...p, qty: Math.min(Math.max(qty, 1), 99) }];
    });
  }

  function setQty(id: number | string, qty: number) {
    setItems((curr) =>
      curr
        .map((i) =>
          String(i.id) === String(id) ? { ...i, qty: Math.min(Math.max(qty, 1), 99) } : i
        )
        .filter((i) => i.qty > 0)
    );
  }

  function remove(id: number | string) {
    setItems((curr) => curr.filter((i) => String(i.id) !== String(id)));
  }

  function clear() {
    setItems([]);
  }

  const totalQty = useMemo(() => items.reduce((acc, it) => acc + it.qty, 0), [items]);
  const totalPrice = useMemo(
    () =>
      items.reduce((acc, it) => {
        const v = Number(it.valor || 0);
        return acc + v * it.qty;
      }, 0),
    [items]
  );

  const value: CartState = { items, add, setQty, remove, clear, totalQty, totalPrice };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart deve estar dentro do CartProvider");
  return v;
};
