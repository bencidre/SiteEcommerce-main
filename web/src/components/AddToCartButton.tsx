// src/components/AddToCartButton.tsx
'use client';
import { useCart } from '@/context/cart';
import type { Produto as ProdutoCart } from '@/context/cart';

type Props = { produto: ProdutoCart; qtd?: number };

export default function AddToCartButton({ produto, qtd = 1 }: Props) {
  const { add } = useCart();
  const valorNumber = Number(produto?.valor ?? 0); // normaliza aqui

  return (
    <button
      className="px-4 py-2 bg-black text-white rounded"
      onClick={() => add({ ...produto, valor: valorNumber }, qtd)}
    >
      Adicionar ao carrinho
    </button>
  );
}
