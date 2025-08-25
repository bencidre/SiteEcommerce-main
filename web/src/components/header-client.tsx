/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/context/cart";

/** Util p/ pegar string de forma segura */
function getStr(u: unknown, key: "nome" | "name" | "email"): string | undefined {
  return u && typeof u === "object" && typeof (u as any)[key] === "string"
    ? (u as any)[key]
    : undefined;
}
function getDisplayName(u: unknown): string {
  return getStr(u, "nome") ?? getStr(u, "name") ?? getStr(u, "email") ?? "cliente";
}

export default function HeaderClient({ me }: { me: any | null }) {
  const { user, loading, logout } = useAuth();
  const { items } = useCart();

  // se vier no formato { user: {...} }, extrai:
  const meUser = me && typeof me === "object" && "user" in me ? (me as any).user : me;

  // prioriza o usuário do contexto (reflete login imediatamente),
  // senão usa o que veio do SSR (meUser)
  const who = user ?? meUser;
  const isLogged = !!who;
  const displayName = getDisplayName(who);

  const count = items.reduce((acc: number, it: any) => acc + (it?.qty ?? 1), 0);

  return (
    <div className="flex items-center gap-3">
      {/* Carrinho */}
      <Link href="/carrinho" className="relative inline-block">
        <span role="img" aria-label="Carrinho">🛒</span>
        {count > 0 && (
          <span className="absolute -top-2 -right-2 text-xs rounded-full px-2 py-0.5 bg-red-600 text-white">
            {count}
          </span>
        )}
      </Link>

      {/* Autenticação */}
      {loading && !user ? (
        <span className="text-sm text-gray-500">carregando...</span>
      ) : isLogged ? (
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">Olá, {displayName}</span>
          <Link
            href="/conta/perfil"
            className="rounded-xl bg-black text-white px-3 py-1.5 text-sm"
          >
            Perfil
          </Link>
          <button
            onClick={logout}
            className="text-sm px-3 py-1 rounded border hover:bg-gray-50"
          >
            Sair
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          className="rounded-xl bg-black text-white px-3 py-1.5 text-sm"
        >
          Entrar
        </Link>
      )}
    </div>
  );
}
