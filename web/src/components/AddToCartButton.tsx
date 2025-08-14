// src/components/AddToCartButton.tsx
"use client";

import React from "react";
import { useCart } from "@/context/cart";
import type { Produto } from "@/lib/api";

export default function AddToCartButton({ produto, qtd = 1 }: { produto: Produto; qtd?: number }) {
  const { add } = useCart();
  return (
    <button
      className="inline-flex items-center rounded-md bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 transition"
      onClick={() => add(produto, qtd)}
    >
      Adicionar ao carrinho
    </button>
  );
}
