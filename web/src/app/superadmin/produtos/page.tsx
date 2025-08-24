/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Produto = {
  id: string;
  nome: string;
  preco?: number;
  estoque?: number;
  ativo?: boolean;
  categoria?: string;
};

function normalizeProdutos(payload: any): Produto[] {
  // pega o primeiro array plausível
  const candidates = [
    payload,
    payload?.produtos,
    payload?.items,
    payload?.data,
    payload?.results,
    payload?.rows,
    payload?.content,
  ].filter(Array.isArray) as any[][];

  const arr: any[] = candidates[0] || [];
  return arr.map((p: any) => {
    const idRaw = p?.id ?? p?._id ?? p?.produtoId ?? p?.codigo ?? p?.uuid;
    const nomeRaw = p?.nome ?? p?.name ?? p?.titulo ?? p?.title ?? "Produto";
    const precoRaw = p?.preco ?? p?.price ?? p?.valor;
    const estoqueRaw = p?.estoque ?? p?.stock ?? p?.quantidade ?? p?.qtd;
    const ativoRaw =
      p?.ativo ?? p?.isActive ?? p?.enabled ?? (String(p?.status || "").toLowerCase() === "ativo");
    const catRaw =
      p?.categoria?.nome ??
      p?.categoriaNome ??
      p?.categoria_name ??
      p?.categoriaId ??
      p?.categoryId ??
      p?.categoria ??
      p?.category ??
      "";

    return {
      id: idRaw != null ? String(idRaw) : "",
      nome: String(nomeRaw),
      preco: precoRaw != null ? Number(precoRaw) : undefined,
      estoque: estoqueRaw != null ? Number(estoqueRaw) : undefined,
      ativo: Boolean(ativoRaw),
      categoria: catRaw != null ? String(catRaw) : "",
    };
  }).filter(p => p.id !== "");
}

export default function ProdutosListPage() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<Produto[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

    async function load() {
    setLoading(true);
    setErr(null);
    try {
        const url = new URL("/internal/superadmin/api/produtos", window.location.origin);
        if (q.trim()) {
        url.searchParams.set("q", q.trim());
        }

        const res = await fetch(url.toString(), {
        cache: "no-store",
        credentials: "include", // mantém a sessão admin
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const json = await res.json();
        setData(normalizeProdutos(json));
    } catch (e) {
        setErr("Não foi possível carregar os produtos.");
        setData([]);
    } finally {
        setLoading(false);
    }
    }


  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  // debounce simples para busca
  useEffect(() => {
    const t = setTimeout(() => load(), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  async function remover(id: string) {
    if (!id) return;
    const ok = confirm("Remover este produto?");
    if (!ok) return;
    setRemoving(id);
    try {
      // usa o proxy interno para chamar o Express: GET /superadmin/produtos/:id/remover
      const res = await fetch(`/internal/superadmin/produtos/${encodeURIComponent(id)}/remover`, {
        method: "GET",
        credentials: "include",
      });
      if (res.status >= 200 && res.status < 400) {
        await load();
      } else {
        const txt = await res.text();
        alert(`Falha ao remover (HTTP ${res.status}). ${txt.slice(0, 200)}`);
      }
    } catch {
      alert("Erro de rede ao remover.");
    } finally {
      setRemoving(null);
    }
  }

  const total = data.length;
  const hasItems = total > 0;

  return (
    <main className="p-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Produtos</h1>
        <Link
          href="/superadmin/produtos/criar"
          className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black w-fit"
        >
          Criar produto
        </Link>
      </header>

      <div className="mb-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome, SKU, etc."
          className="w-full sm:w-96 rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      {loading && <div className="text-sm text-gray-500">Carregando...</div>}
      {err && <div className="text-sm text-red-600">{err}</div>}

      {!loading && !err && !hasItems && (
        <div className="text-sm text-gray-500">Nenhum produto encontrado.</div>
      )}

      {!loading && !err && hasItems && (
        <div className="overflow-x-auto rounded-2xl border bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-3 py-2 text-left">ID</th>
                <th className="px-3 py-2 text-left">Nome</th>
                <th className="px-3 py-2 text-left">Categoria</th>
                <th className="px-3 py-2 text-left">Preço</th>
                <th className="px-3 py-2 text-left">Estoque</th>
                <th className="px-3 py-2 text-left">Ativo</th>
                <th className="px-3 py-2 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="px-3 py-2">{p.id}</td>
                  <td className="px-3 py-2">{p.nome}</td>
                  <td className="px-3 py-2">{p.categoria || "-"}</td>
                  <td className="px-3 py-2">
                    {p.preco != null ? p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "-"}
                  </td>
                  <td className="px-3 py-2">{p.estoque ?? "-"}</td>
                  <td className="px-3 py-2">{p.ativo ? "Sim" : "Não"}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/superadmin/produtos/${encodeURIComponent(p.id)}/edit`}
                        className="rounded-lg border px-3 py-1.5 hover:bg-gray-50"
                      >
                        Editar
                      </Link>
                      <button
                        onClick={() => remover(p.id)}
                        disabled={removing === p.id}
                        className="rounded-lg border px-3 py-1.5 hover:bg-gray-50 text-red-600 disabled:opacity-60"
                      >
                        {removing === p.id ? "Removendo..." : "Remover"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs text-gray-500" colSpan={7}>
                  {total} produto{total === 1 ? "" : "s"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </main>
  );
}
