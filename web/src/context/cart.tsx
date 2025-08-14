// src/context/cart.tsx
"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Produto } from "@/src/lib/api";

export type CartItem = {
  id: number;
  nome: string;
  preco: number;
  imagem?: string | null;
  qtd: number;
};

type CartCtx = {
  items: CartItem[];
  add: (p: Produto, qtd?: number) => void;
  remove: (id: number) => void;
  clear: () => void;
  total: number;
  count: number;
};

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("cart:v1");
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("cart:v1", JSON.stringify(items));
  }, [items]);

  const add: CartCtx["add"] = (p, qtd = 1) => {
    if (!p?.id) return;
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === p.id);
      if (i >= 0) {
        const clone = [...prev];
        clone[i] = { ...clone[i], qtd: clone[i].qtd + qtd };
        return clone;
      }
      return [
        ...prev,
        {
          id: p.id,
          nome: p.nome,
          preco: Number(p.valor ?? 0),
          imagem: p.imagem ?? null,
          qtd,
        },
      ];
    });
  };

  const remove = (id: number) => setItems((prev) => prev.filter((x) => x.id !== id));
  const clear  = () => setItems([]);

  const total = useMemo(() => items.reduce((s, it) => s + it.preco * it.qtd, 0), [items]);
  const count = useMemo(() => items.reduce((s, it) => s + it.qtd, 0), [items]);

  return (
    <Ctx.Provider value={{ items, add, remove, clear, total, count }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart precisa estar dentro do <CartProvider>");
  return ctx;
}
