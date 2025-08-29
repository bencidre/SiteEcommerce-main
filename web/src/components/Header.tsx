// src/components/Header.tsx
import Link from "next/link";
import { headers } from "next/headers";
// import CartButton from "./cart-button"; // ⬅️ não precisamos mais
import UserMenu from "./user-menu";
import MiniCart from "./MiniCart";

type Me = { id?: string; email?: string; name?: string | null; nome?: string | null; role?: string | null };

function baseUrlFrom(h: Headers) {
  const proto =
    h.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "production" ? "https" : "http");
  const host =
    h.get("x-forwarded-host") ??
    h.get("host") ??
    (process.env.FRONT_ORIGIN?.replace(/^https?:\/\//, "") || "localhost:3001");
  return `${proto}://${host}`;
}

async function getMe(): Promise<Me | null> {
  const h = await headers();
  const base = baseUrlFrom(h);
  const cookieHeader = h.get("cookie") || "";

  try {
    const res = await fetch(`${base}/api/auth/me`, {
      cache: "no-store",
      headers: { cookie: cookieHeader },
      redirect: "manual",
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return (data?.user as Me) ?? null;
  } catch {
    return null;
  }
}

export default async function Header() {
  const me = await getMe();

  return (
    <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <nav className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-4">
        <Link href="/" className="font-semibold">Minha Loja</Link>

        <Link href="/produtos" className="text-sm text-gray-600 hover:text-black">
          Produtos
        </Link>
        <Link href="/promocoes" className="text-sm text-gray-600 hover:text-black">
          Promoções
        </Link>

        <div className="ml-auto flex items-center gap-3 relative z-[65]">
          {/* MiniCart com preview ao passar o mouse */}
          <MiniCart cartHref="/carrinho" checkoutHref="/checkout" />

          {me ? (
            <UserMenu
              name={me.name || me.nome || me.email || "Perfil"}
              links={[
                { href: "/conta/perfil/dashboard", label: "Dashboard do Usuário" },
                { href: "/conta/perfil", label: "Meus Dados" },
                { href: "/conta/perfil/favoritos", label: "Meus favoritos" },
                { href: "/conta/perfil/pedidos", label: "Minhas compras" },
              ]}
            />
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-black text-white px-3 py-1.5 text-sm"
            >
              Entrar
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
