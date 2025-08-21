"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { fetchCarrinho } from "@/lib/carrinho";

type BackendItem = {
  produto: {
    id: string | number;
    nome: string;
    valor: number;
    imagem?: string | null;
    ativo: boolean;
    quantidade: number;
  };
  qty: number;
};

export type Item = {
  id: string | number;
  nome: string;
  valor: number;
  imagem?: string | null;
  qty: number;
  disponivel: boolean;
};

type CartContextType = {
  items: Item[];
  add: (p: Item, qty?: number) => void;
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

  // Carrega do backend e localStorage
  useEffect(() => {
    fetchCarrinho()
      .then((data: BackendItem[]) => {
        const availableItems: Item[] = data.map((item) => ({
          id: item.produto.id,
          nome: item.produto.nome,
          valor: Number(item.produto.valor),
          imagem: item.produto.imagem ?? null,
          qty: item.qty,
          disponivel: item.produto.ativo && item.produto.quantidade > 0,
        }));
        setItems(availableItems);
      })
      .catch(() => setItems([]));
  }, []);

  // Atualiza localStorage sempre que os itens mudam
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  const api: CartContextType = useMemo(() => ({
    items,
    add: (p, qty = 1) => {
      if (!p.disponivel) return; // impede adicionar indisponível
      setItems((curr) => {
        const i = curr.findIndex((x) => String(x.id) === String(p.id));
        if (i >= 0) {
          const next = [...curr];
          next[i] = { ...next[i], qty: next[i].qty + qty };
          return next;
        }
        return [...curr, { ...p, qty }];
      });
    },
    remove: (id) => setItems((curr) => curr.filter((x) => String(x.id) !== String(id))),
    update: (id, qty) => {
      setItems((curr) =>
        curr.map((x) =>
          String(x.id) === String(id)
            ? { ...x, qty: Math.max(1, qty), disponivel: x.disponivel }
            : x
        )
      );
    },
    clear: () => setItems([]),
    totalQty: items.reduce((s, i) => (i.disponivel ? s + i.qty : s), 0),
    subtotal: items.reduce((s, i) => (i.disponivel ? s + i.qty * i.valor : s), 0),
  }), [items]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
