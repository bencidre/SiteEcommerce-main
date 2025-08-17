// src/app/providers.tsx
"use client";

import * as React from "react";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/context/cart"; // <- importe do seu contexto de carrinho

export default function Providers({ children }: { children: React.ReactNode }) {
  // Se o carrinho for dependente do usuário logado, mantenha CartProvider dentro do AuthProvider.
  return (
    <AuthProvider>
      <CartProvider>
        {children}
      </CartProvider>
    </AuthProvider>
  );
}
