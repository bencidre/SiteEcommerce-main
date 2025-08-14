// src/components/Header.tsx
"use client";

import Link from "next/link";
import MiniCart from "./MiniCart";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2">
          <img src="/logo.png" alt="Logo" className="h-7 w-auto" />
          <span className="hidden text-sm font-semibold sm:inline">Minha Loja</span>
        </Link>

        <nav className="flex items-center gap-4">
          <Link href="/produtos" className="text-sm text-gray-700 hover:text-gray-900">
            Produtos
          </Link>
          <Link href="/login" className="text-sm text-gray-700 hover:text-gray-900">
            Login
          </Link>
          <MiniCart />
        </nav>
      </div>
    </header>
  );
}
