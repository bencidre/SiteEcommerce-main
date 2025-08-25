// src/components/cart-button.tsx
"use client";

import Link from "next/link";
import { useCart } from "@/context/cart";

export default function CartButton() {
  const { items } = useCart();
  const count = items.reduce((acc, it) => acc + (it.qty ?? 1), 0);

  return (
    <Link href="/carrinho" className="relative inline-block" title="Carrinho">
      <span role="img" aria-label="Carrinho">🛒</span>
      {count > 0 && (
        <span className="absolute -top-2 -right-2 text-xs rounded-full px-2 py-0.5 bg-red-600 text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
