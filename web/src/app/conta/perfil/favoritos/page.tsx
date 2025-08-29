// web/src/app/conta/perfil/favoritos/page.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import ProductCardSmall from "@/components/ProductCardSmall";

export const dynamic = "force-dynamic";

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

async function getFavoritosSSR() {
  const h = await headers();
  const base = baseUrlFrom(h);
  const cookie = h.get("cookie") || "";

  const res = await fetch(`${base}/api/favoritos`, {
    cache: "no-store",
    headers: { cookie },
    redirect: "manual",
  });

  if (res.status === 401) {
    // sem sessão -> manda pro login e volta pra esta página depois
    redirect(`/login?next=/conta/perfil/favoritos`);
  }
  if (!res.ok) {
    // qualquer outro erro, trata como vazio
    return [] as any[];
  }

  const data = await res.json().catch(() => ({ produtos: [] as any[] }));
  return data?.produtos ?? [];
}

export default async function FavoritosPage() {
  const favoritos = await getFavoritosSSR();

  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold">Meus Favoritos</h2>

      {favoritos.length === 0 ? (
        <p className="text-sm text-gray-600">
          Você ainda não favoritou nenhum produto.
          <Link href="/produtos" className="text-emerald-700 hover:underline ml-1">
            Ver produtos
          </Link>
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {favoritos.map((p: any) => (
            <ProductCardSmall key={p.id} p={p} />
          ))}
        </div>
      )}
    </section>
  );
}
