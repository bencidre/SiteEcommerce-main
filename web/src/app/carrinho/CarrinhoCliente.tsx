/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/carrinho/CarrinhoClient.tsx
"use client";

import React from "react";
import Link from "next/link";
import { useCart } from "@/context/cart";

export default function CarrinhoClient() {
  const { items, setQty, remove, clear, totalPrice } = useCart();

  if (!items.length) {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-semibold">Seu carrinho está vazio</h1>
        <p className="mt-2 text-gray-500">Que tal explorar nossos produtos?</p>
        <Link
          href="/produtos"
          className="mt-6 inline-block rounded-md bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 transition"
        >
          Ver produtos
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
      {/* Lista de itens */}
      <div className="rounded-lg bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Itens ({items.length})</h2>
          <button className="text-sm text-red-600 hover:underline" onClick={() => clear()}>
            Limpar carrinho
          </button>
        </div>

        <ul className="divide-y">
          {items.map((it: any) => (
            <li key={it.id} className="flex gap-4 py-4">
              <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded bg-gray-100">
                <img
                  src={
                    it.imagem
                      ? it.imagem.startsWith("/")
                        ? it.imagem
                        : `/uploads/${it.imagem}`
                      : "/placeholder.jpg"
                  }
                  alt={it.nome}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="flex-1">
                <p className="font-medium">{it.nome}</p>
                <p className="text-sm text-gray-500">
                  {Number(it.valor || 0).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </p>

                <div className="mt-2 flex items-center gap-3">
                  <label className="text-sm text-gray-500">Qtd:</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={it.qty}
                    onChange={(e) => setQty(it.id, Number(e.target.value || 1))}
                    className="h-9 w-16 rounded border px-2 text-center"
                  />
                  <button
                    className="text-sm text-red-600 hover:underline"
                    onClick={() => remove(it.id)}
                  >
                    Remover
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Resumo */}
      <aside className="h-fit rounded-lg bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Resumo</h2>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-gray-600">Total</span>
          <span className="text-xl font-bold text-emerald-600">
            {Number(totalPrice).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>
        </div>

        <Link
          href="/checkout"
          className="mt-5 block w-full rounded-md bg-emerald-600 px-4 py-2 text-center text-white transition hover:bg-emerald-700"
        >
          Finalizar compra
        </Link>
      </aside>
    </div>
  );
}
