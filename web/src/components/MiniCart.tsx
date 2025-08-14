// src/components/MiniCart.tsx
"use client";

import { useState } from "react";
import { useCart } from "@/src/context/cart";
import { moneyBR } from "@/src/lib/format";

export default function MiniCart() {
  const { items, total, remove, clear, count } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        className="relative rounded-md border px-3 py-1.5 hover:bg-gray-100"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir carrinho"
      >
        🛒
        {count > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 text-xs text-white">
            {count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 rounded-lg border bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <strong>Carrinho</strong>
            {items.length > 0 && (
              <button className="text-xs text-gray-500 hover:text-gray-700" onClick={clear}>
                Limpar
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="text-sm text-gray-500">Seu carrinho está vazio.</p>
          ) : (
            <ul className="space-y-2">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3">
                  <div className="h-12 w-12 overflow-hidden rounded bg-gray-100">
                    <img
                      src={
                        !it.imagem ? "/placeholder.jpg"
                        : it.imagem!.startsWith("/") ? it.imagem!
                        : `/uploads/${it.imagem}`
                      }
                      alt={it.nome}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{it.nome}</p>
                    <p className="text-xs text-gray-500">
                      {it.qtd} × {moneyBR(it.preco)}
                    </p>
                  </div>
                  <button
                    className="text-xs text-red-600 hover:underline"
                    onClick={() => remove(it.id)}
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

          <button className="mt-3 w-full rounded-md bg-emerald-600 px-3 py-2 text-white hover:bg-emerald-700">
            Finalizar compra
          </button>
        </div>
      )}
    </div>
  );
}
