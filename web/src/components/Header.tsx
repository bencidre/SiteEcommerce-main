// src/components/Header.tsx
'use client';

import Link from 'next/link';
import { useCart } from '@/context/cart';
import { useAuth } from '@/lib/auth-context'; // <-- mesmo alias "@/lib/auth-context"

export default function Header() {
  const { items } = useCart();
  const { user, loading, logout } = useAuth();

  const count = items.reduce((acc, it) => acc + (it.qty ?? 1), 0);

  return (
    <header className="flex items-center justify-between p-4 border-b">
      <Link href="/" className="text-lg font-semibold">Minha Loja</Link>

      <nav className="flex gap-4 items-center">
        <Link href="/produtos">Produtos</Link>

        {loading ? (
          <span className="text-sm text-gray-500">carregando...</span>
        ) : user ? (
          <div className="flex items-center gap-3">
            <span className="text-sm">Olá, <strong>{user.name || user.email}</strong></span>
            <button onClick={logout} className="text-sm px-3 py-1 rounded border hover:bg-gray-50">Sair</button>
          </div>
        ) : (
          <Link href="/login" className="px-3 py-1 rounded bg-black text-white text-sm">Entrar</Link>
        )}

        <Link href="/carrinho" className="relative inline-block">
          <span role="img" aria-label="Carrinho">🛒</span>
          {count > 0 && (
            <span className="absolute -top-2 -right-2 text-xs rounded-full px-2 py-0.5 bg-red-600 text-white">
              {count}
            </span>
          )}
        </Link>
      </nav>
    </header>
  );
}
