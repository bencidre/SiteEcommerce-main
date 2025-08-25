import Link from "next/link";
import { headers } from "next/headers";

const API_BASE = process.env.BACK_ORIGIN || process.env.NEXT_PUBLIC_BACK_ORIGIN || "http://localhost:3000";

async function getMe() {
  const h = await headers();
  const cookieHeader = h.get("cookie") || "";
  const r = await fetch(`${API_BASE}/api/auth/me`, {
    cache: "no-store",
    headers: { cookie: cookieHeader },
    redirect: "manual",
  });
  if (!r.ok) return null;
  try { return await r.json(); } catch { return null; }
}

export default async function SiteHeader() {
  const me = await getMe();
  const nome = me?.user?.nome ?? me?.user?.name ?? me?.user?.email;

  return (
    <header className="border-b bg-white">
      <nav className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-4">
        <Link href="/" className="font-semibold">Minha Loja</Link>
        <Link href="/produtos" className="text-sm text-gray-600 hover:text-black">Produtos</Link>

        <div className="ml-auto flex items-center gap-3">
          {me?.user ? (
            <>
              <span className="text-sm text-gray-600">Olá, {nome}</span>
              <Link href="/conta/perfil" className="rounded-xl bg-black text-white px-3 py-1.5 text-sm">Perfil</Link>
            </>
          ) : (
            <Link href="/login" className="rounded-xl bg-black text-white px-3 py-1.5 text-sm">Entrar</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
