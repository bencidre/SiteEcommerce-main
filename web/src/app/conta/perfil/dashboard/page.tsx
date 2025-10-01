/* eslint-disable @typescript-eslint/no-explicit-any */
import { headers } from "next/headers";
import AdminOrdersSection from "@/components/AdminOrdersSection";

export const dynamic = "force-dynamic";

type Me = { id?: string; email?: string; name?: string | null; role?: string | null; nome?: string | null };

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
  const cookie = h.get("cookie") || "";
  try {
    const res = await fetch(`${base}/api/auth/me`, {
      cache: "no-store",
      headers: { cookie },
      redirect: "manual",
    });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    return (j?.user as Me) ?? null;
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const me = await getMe();
  const isAdmin = (me?.role || "").toLowerCase() === "admin";

  return (
    <section className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-semibold">Dashboard do Usuário</h1>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Pedidos</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Itens comprados</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Favoritos</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Última compra</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
      </div>

      <div className="rounded-xl border p-4 mt-4">
        <h3 className="font-medium">Atividade recente</h3>
        <p className="text-sm text-gray-600 mt-1">Sem registros ainda.</p>
      </div>

      {isAdmin && (
        <div className="rounded-xl border p-4 mt-6">
          <h3 className="font-medium mb-2">Pedidos dos clientes</h3>
          <AdminOrdersSection />
        </div>
      )}
    </section>
  );
}
