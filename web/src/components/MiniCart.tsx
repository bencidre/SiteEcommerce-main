// src/components/MiniCart.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/cart";
import { moneyBR } from "@/lib/format";
import { fixUrl } from "@/lib/fixUrl";

type CartItemLike = {
  id: string | number;
  nome: string;
  valor: number;         // preço unitário em REAIS
  qtd?: number;          // quantidade
  imagem?: string | null;
};

type Props = {
  cartHref?: string;
  checkoutHref?: string;
};

export default function MiniCart({
  cartHref = "/carrinho",
  checkoutHref = "/checkout",
}: Props) {
  const { items, remove, clear } = useCart() as {
    items: CartItemLike[];
    remove: (id: CartItemLike["id"]) => void;
    clear: () => void;
  };

  // Derivados locais (seu estado não expõe count/total)
  const count = useMemo(
    () => (items || []).reduce((acc, it) => acc + (it.qtd ?? 1), 0),
    [items]
  );
  const total = useMemo(
    () => (items || []).reduce((acc, it) => acc + (it.valor ?? 0) * (it.qtd ?? 1), 0),
    [items]
  );

  const [open, setOpen] = useState(false);
  const closeTimer = useRef<NodeJS.Timeout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openNow() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }
  function closeWithDelay() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 160);
  }

  return (
    <div
      ref={rootRef}
      className="relative z-[70]"
      onMouseEnter={openNow}
      onMouseLeave={closeWithDelay}
    >
      <button
        className="relative rounded-md border px-3 py-1.5 hover:bg-gray-100"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Abrir carrinho"
      >
        🛒
        {count > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 text-xs text-white">
            {count}
          </span>
        )}
      </button>

      <div
        className={[
          "absolute right-0 top-full mt-2 w-80 rounded-xl border bg-white p-3 shadow-2xl",
          "transition-all duration-150",
          open ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-1",
        ].join(" ")}
        role="dialog"
        aria-label="Pré-visualização do carrinho"
      >
        <div className="mb-2 flex items-center justify-between">
          <strong className="text-sm">Carrinho</strong>
          {items.length > 0 && (
            <button className="text-xs text-gray-500 hover:text-gray-700" onClick={clear}>
              Limpar
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-gray-500">Seu carrinho está vazio.</p>
        ) : (
          <ul className="space-y-2 max-h-64 overflow-auto pr-1">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-3">
                <div className="h-12 w-12 overflow-hidden rounded bg-gray-100 ring-1 ring-gray-200">
                  <img
                    src={fixUrl(it.imagem) || "/images/placeholder-product.png"}
                    alt={it.nome}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium">{it.nome}</p>
                  <p className="text-xs text-gray-500">
                    {it.qtd ?? 1} × {moneyBR(it.valor ?? 0)}
                  </p>
                </div>
                <button
                  className="text-xs text-red-600 hover:underline"
                  onClick={() => remove(it.id)}
                  aria-label={`Remover ${it.nome}`}
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex items-center justify-between border-t pt-3">
          <span className="text-sm text-gray-600">Total</span>
          <span className="text-base font-semibold">{moneyBR(total)}</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link
            href={cartHref}
            className="rounded-md border px-3 py-2 text-center text-sm hover:bg-gray-50"
          >
            Ver carrinho
          </Link>
          <Link
            href={checkoutHref}
            className="rounded-md bg-emerald-600 px-3 py-2 text-center text-sm text-white hover:bg-emerald-700"
          >
            Finalizar compra
          </Link>
        </div>

        <p className="mt-2 text-[11px] text-gray-400">
          Frete e descontos aplicados no checkout.
        </p>
      </div>
    </div>
  );
}
