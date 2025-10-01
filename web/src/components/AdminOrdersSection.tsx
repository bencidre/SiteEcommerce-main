/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { moneyBR } from "@/lib/format";

type AdminOrder = {
  id: number | string;
  numero: string;
  createdAt?: string | Date | null;
  total?: number | null; // centavos
  status?: string | null;
  usuario?: { id?: string; email?: string | null; nome?: string | null } | null;
};

export default function AdminOrdersSection() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "Falha ao carregar pedidos");
      }
      const j = await res.json();
      setOrders(Array.isArray(j?.orders) ? j.orders : []);
    } catch (e: any) {
      setError(e?.message || "Erro ao carregar pedidos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function setDispatched(id: AdminOrder["id"], dispatched: boolean) {
    setSavingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${id}/dispatch`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dispatched }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error || "Falha ao atualizar status");
      }
      const j = await res.json();
      // atualiza local
      setOrders((prev) =>
        prev.map((o) =>
          String(o.id) === String(id) ? { ...o, status: j?.order?.status ?? (dispatched ? "despachado" : null) } : o
        )
      );
    } catch (e: any) {
      setError(e?.message || "Erro ao salvar");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          {loading ? "Carregando…" : `${orders.length} pedido(s)`}
          {error ? <span className="ml-2 text-red-600">{error}</span> : null}
        </p>
        <button
          onClick={load}
          className="text-sm rounded-md border px-3 py-1.5 hover:bg-gray-50"
          disabled={loading}
        >
          Atualizar
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[720px] w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500">
              <th className="py-2 pr-4">Pedido</th>
              <th className="py-2 pr-4">Cliente</th>
              <th className="py-2 pr-4">Data</th>
              <th className="py-2 pr-4">Total</th>
              <th className="py-2 pr-4">Despachado</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="py-3 pr-4" colSpan={5}>Carregando…</td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td className="py-3 pr-4" colSpan={5}>Nenhum pedido encontrado.</td>
              </tr>
            ) : (
              orders.map((o) => {
                const dt = o.createdAt ? new Date(o.createdAt) : null;
                const isDesp = (o.status || "").toLowerCase() === "despachado";
                return (
                  <tr key={String(o.id)} className="border-t">
                    <td className="py-3 pr-4 font-medium">#{o.numero || o.id}</td>
                    <td className="py-3 pr-4">
                      {o?.usuario?.nome || o?.usuario?.email || "—"}
                    </td>
                    <td className="py-3 pr-4">
                      {dt ? `${dt.toLocaleDateString("pt-BR")} ${dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "—"}
                    </td>
                    <td className="py-3 pr-4">
                      {typeof o.total === "number" ? moneyBR((o.total || 0) / 100) : "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        className="rounded-md border px-2 py-1 bg-white"
                        value={isDesp ? "1" : "0"}
                        onChange={(e) => setDispatched(o.id, e.target.value === "1")}
                        disabled={savingId === o.id}
                        aria-label="Selecionar status de despacho"
                      >
                        <option value="0">Não</option>
                        <option value="1">Sim</option>
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
