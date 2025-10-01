/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { moneyBR } from "@/lib/format";

type AdminOrderItem = {
  produtoId: number | null;
  nome: string | null;
  imagem?: string | null;
  valorUnit: number; // centavos
  quantidade: number;
};

type AdminOrder = {
  id: number | string;
  numero?: string | null;
  status?: string | null;         // ex: "despachado" | "pendente" | ...
  dispatched?: boolean | null;    // backend pode mandar isso
  createdAt?: string | Date | null;
  total: number;                  // centavos
  user?: { id?: string; nome?: string | null; email?: string | null } | null;
  items?: AdminOrderItem[];
};

function asDate(d?: string | Date | null) {
  try {
    if (!d) return null;
    const dt = typeof d === "string" ? new Date(d) : d;
    return Number.isNaN(+dt) ? null : dt;
  } catch {
    return null;
  }
}

export default function AdminOrdersPage() {
  const router = useRouter();

  // filtros/estado
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"todos" | "pendente" | "despachado">("todos");
  const [expanded, setExpanded] = useState<Record<string | number, boolean>>({});

  // estilos reutilizáveis
  const controlH = "h-11";
  const btnPrimary =
    `inline-flex items-center justify-center ${controlH} px-4 rounded-xl bg-black text-white hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-black/20 transition whitespace-nowrap text-sm`;
  const inputBase =
    `${controlH} w-full rounded-xl border px-3 text-sm outline-none focus:ring-2 focus:ring-black/10`;
  const selBase =
    `${controlH} rounded-xl border px-3 text-sm outline-none focus:ring-2 focus:ring-black/10`;

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        setErr("Sem permissão para visualizar pedidos.");
        setOrders([]);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // Aceita vários formatos: { orders }, { pedidos }, array direto
      const arr: any[] = Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data?.pedidos)
        ? data.pedidos
        : Array.isArray(data)
        ? data
        : [];

      const mapped: AdminOrder[] = arr.map((o: any) => ({
        id: o.id ?? o.numero ?? o.orderId ?? o.codigo ?? o.uuid,
        numero: o.numero ?? String(o.id ?? ""),
        status: o.status ?? null,
        dispatched: typeof o.dispatched === "boolean" ? o.dispatched : (o.status === "despachado"),
        createdAt: o.createdAt ?? o.data ?? o.created_at ?? null,
        total: o.total ?? o.totalCents ?? 0,
        user: o.user ?? o.usuario ?? o.cliente ?? null,
        items: Array.isArray(o.items ?? o.itens) ? (o.items ?? o.itens).map((it: any) => ({
          produtoId: it.produtoId ?? it.produto_id ?? it.id ?? null,
          nome: it.nome ?? it.productName ?? "Produto",
          imagem: it.imagem ?? null,
          valorUnit: it.valorUnit ?? it.valor ?? 0,
          quantidade: it.quantidade ?? it.qtd ?? 1,
        })) : [],
      }));

      // ordena por data desc (fallback por id)
      mapped.sort((a, b) => {
        const ad = asDate(a.createdAt)?.getTime() ?? 0;
        const bd = asDate(b.createdAt)?.getTime() ?? 0;
        if (ad !== bd) return bd - ad;
        return String(b.id).localeCompare(String(a.id));
      });

      setOrders(mapped);
    } catch (e: any) {
      setErr(e?.message || "Erro ao carregar pedidos");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return orders.filter((o) => {
      const okStatus =
        status === "todos" ? true :
        status === "despachado" ? (o.dispatched || o.status === "despachado") :
        !(o.dispatched || o.status === "despachado");

      if (!qq) return okStatus;

      const texto =
        `${o.id} ${o.numero ?? ""} ${o.status ?? ""} ${o.user?.nome ?? ""} ${o.user?.email ?? ""}`
          .toLowerCase();

      return okStatus && texto.includes(qq);
    });
  }, [orders, q, status]);

  async function toggleDispatch(order: AdminOrder, nextValue: boolean) {
    try {
      // otimista
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, dispatched: nextValue, status: nextValue ? "despachado" : (o.status === "despachado" ? "pendente" : o.status) } : o
        )
      );

      const res = await fetch(`/api/admin/orders/${order.id}/dispatch`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dispatched: nextValue }),
      });
      if (!res.ok) {
        throw new Error(`Falha ao atualizar (HTTP ${res.status})`);
      }
    } catch (e) {
      // rollback simples
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, dispatched: !nextValue, status: !nextValue ? "despachado" : "pendente" } : o
        )
      );
      alert("Não foi possível atualizar o status do pedido.");
    }
  }

  return (
    <main className="p-8">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Pedidos dos clientes</h1>
        <div className="flex items-stretch gap-2">
          <input
            className={inputBase}
            placeholder="Buscar por #, cliente ou e-mail…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            className={selBase}
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
          >
            <option value="todos">Todos</option>
            <option value="pendente">Pendentes</option>
            <option value="despachado">Despachados</option>
          </select>
          <button className={btnPrimary} onClick={load} title="Recarregar">
            Recarregar
          </button>
        </div>
      </header>

      <section className="rounded-2xl border bg-white shadow-sm">
        {loading ? (
          <div className="p-6 text-sm text-gray-600">Carregando…</div>
        ) : err ? (
          <div className="p-6 text-sm text-red-600">{err}</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-sm text-gray-600">Nenhum pedido encontrado.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-left">Pedido</th>
                  <th className="px-4 py-3 text-left">Cliente</th>
                  <th className="px-4 py-3 text-left">Data</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3">Despachado?</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const dt = asDate(o.createdAt);
                  const isOpen = !!expanded[o.id];
                  return (
                    <tr key={o.id} className="border-t align-top">
                      <td className="px-4 py-3">
                        <div className="font-medium">#{o.numero ?? o.id}</div>
                        <div className="text-xs text-gray-500">id: {o.id}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{o.user?.nome || "—"}</div>
                        <div className="text-xs text-gray-500">{o.user?.email || "—"}</div>
                      </td>
                      <td className="px-4 py-3">
                        {dt ? (
                          <>
                            {dt.toLocaleDateString("pt-BR")}{" "}
                            {dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          </>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {moneyBR((o.total || 0) / 100)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${
                          (o.dispatched || o.status === "despachado")
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}>
                          {(o.dispatched || o.status === "despachado") ? "despachado" : (o.status || "pendente")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            className="h-4 w-4"
                            checked={!!(o.dispatched || o.status === "despachado")}
                            onChange={(e) => toggleDispatch(o, e.target.checked)}
                          />
                          <span className="text-xs text-gray-600">Marcar</span>
                        </label>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          className="text-xs rounded-xl border px-3 py-2 hover:bg-gray-50"
                          onClick={() =>
                            setExpanded((prev) => ({ ...prev, [o.id]: !isOpen }))
                          }
                        >
                          {isOpen ? "Ocultar itens" : "Ver itens"}
                        </button>

                        {isOpen && (o.items?.length ?? 0) > 0 && (
                          <div className="mt-3 text-xs text-gray-700">
                            <ul className="grid gap-1">
                              {o.items!.map((it, idx) => (
                                <li key={`${o.id}-${idx}`} className="flex justify-between gap-4">
                                  <span className="truncate">
                                    {it.nome} <span className="text-gray-500">x{it.quantidade}</span>
                                  </span>
                                  <span className="whitespace-nowrap">
                                    {moneyBR((it.valorUnit || 0) / 100)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
