/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Categoria = { id: string; nome: string };

function normalizeCategorias(payload: any): Categoria[] {
  const candidates = [
    payload,
    payload?.categorias,
    payload?.items,
    payload?.data,
    payload?.results,
    payload?.rows,
    payload?.content,
  ].filter(Array.isArray) as any[][];
  const arr: any[] = candidates[0] || [];
  return arr
    .map((c: any) => {
      const id = c?.id ?? c?._id ?? c?.categoriaId ?? c?.idCategoria ?? c?.uuid ?? c?.codigo;
      const nome = c?.nome ?? c?.name ?? c?.titulo ?? c?.title ?? c?.label ?? c?.descricao ?? "";
      return { id: id != null ? String(id) : "", nome: String(nome || "Categoria") };
    })
    .filter((c) => c.id !== "");
}

export default function CategoriasListPage() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<Categoria[]>([]);
  const [removing, setRemoving] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setErr(null);
    try {
      const url = new URL("/internal/superadmin/api/categorias", window.location.origin);
      if (q.trim()) url.searchParams.set("q", q.trim());

      const res = await fetch(url.toString(), {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      setData(normalizeCategorias(json));
    } catch {
      setErr("Não foi possível carregar as categorias.");
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-line */ }, []);
  useEffect(() => {
    const t = setTimeout(() => load(), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [q]);

  async function remover(id: string) {
    if (!id) return;
    if (!confirm("Remover esta categoria?")) return;
    setRemoving(id);
    try {
      // chama o proxy interno que aciona o Express: GET /superadmin/categorias/:id/remove
      const res = await fetch(`/internal/superadmin/categorias/${encodeURIComponent(id)}/remove`, {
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

  return (
    <main className="p-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold">Categorias</h1>
        <Link
          href="/superadmin/categorias/criar"
          className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black w-fit"
        >
          Criar categoria
        </Link>
      </header>

      <div className="mb-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome"
          className="w-full sm:w-96 rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-gray-900/10"
        />
      </div>

      {loading && <div className="text-sm text-gray-500">Carregando...</div>}
      {err && <div className="text-sm text-red-600">{err}</div>}

      {!loading && !err && data.length === 0 && (
        <div className="text-sm text-gray-500">Nenhuma categoria encontrada.</div>
      )}

      {!loading && !err && data.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-3 py-2 text-left">ID</th>
                <th className="px-3 py-2 text-left">Nome</th>
                <th className="px-3 py-2 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id} className="border-t">
                  <td className="px-3 py-2">{c.id}</td>
                  <td className="px-3 py-2">{c.nome}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/superadmin/categorias/${encodeURIComponent(c.id)}/edit`}
                        className="rounded-lg border px-3 py-1.5 hover:bg-gray-50"
                      >
                        Editar
                      </Link>
                      <button
                        onClick={() => remover(c.id)}
                        disabled={removing === c.id}
                        className="rounded-lg border px-3 py-1.5 hover:bg-gray-50 text-red-600 disabled:opacity-60"
                      >
                        {removing === c.id ? "Removendo..." : "Excluir"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs text-gray-500" colSpan={3}>
                  {data.length} categoria{data.length === 1 ? "" : "s"}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </main>
  );
}
