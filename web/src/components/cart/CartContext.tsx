/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

type Item = { id: string | number; nome: string; valor: number; imagem?: string | null; qty: number };
type CartContextType = {
  items: Item[];
  add: (p: any, qty?: number) => void;
  remove: (id: string | number) => void;
  update: (id: string | number, qty: number) => void;
  clear: () => void;
  totalQty: number;
  subtotal: number;
};

const Ctx = createContext<CartContextType | null>(null);
export const useCart = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart deve estar dentro do CartProvider");
  return v;
};

const KEY = "cart:v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  const api: CartContextType = useMemo(() => {
    return {
      items,
      add: (p, qty = 1) =>
        setItems((curr) => {
          const id = p.id;
          const i = curr.findIndex((x) => String(x.id) === String(id));
          if (i >= 0) {
            const next = [...curr];
            next[i] = { ...next[i], qty: next[i].qty + qty };
            return next;
          }
          return [
            ...curr,
            { id, nome: p.nome, valor: Number(p.valor || 0), imagem: p.imagem ?? null, qty },
          ];
        }),
      remove: (id) => setItems((curr) => curr.filter((x) => String(x.id) !== String(id))),
      update: (id, qty) =>
        setItems((curr) =>
          curr.map((x) => (String(x.id) === String(id) ? { ...x, qty: Math.max(1, qty) } : x))
        ),
      clear: () => setItems([]),
      totalQty: items.reduce((s, i) => s + i.qty, 0),
      subtotal: items.reduce((s, i) => s + i.qty * i.valor, 0),
    };
  }, [items]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
