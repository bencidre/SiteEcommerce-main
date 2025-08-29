/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { recomprarPedido } from "@/lib/api";
import { useCart } from "@/context/cart";

export default function RecomprarButton({ pedidoId }: { pedidoId: number }) {
  // Evita erro de tipo se o CartState não tem 'addItem' no tipo
  const cart: any = useCart();

  // Tenta achar o método certo para adicionar item
  const add =
    cart?.add ??
    cart?.addItem ??
    cart?.addProduct ??
    null;

  async function handleClick() {
    try {
      const { items } = await recomprarPedido(pedidoId);
      if (!Array.isArray(items) || !add) return;

      items.forEach((it: any) => {
        add(
          {
            id: it.id ?? it.produtoId,
            nome: it.nome,
            valor: Number(it.valor ?? it.valorUnit ?? 0), // centavos
            imagem: it.imagem || undefined,
          },
          Number(it.quantidade ?? it.qtd ?? 1)
        );
      });
    } catch (e) {
      // opcional: toast
      console.error("[RecomprarButton] erro:", e);
    }
  }

  return (
    <button
      onClick={handleClick}
      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-white text-sm hover:bg-emerald-700"
    >
      Recomprar
    </button>
  );
}
