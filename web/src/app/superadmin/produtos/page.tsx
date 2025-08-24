/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Produto = {
  id: string;
  nome: string;
  preco?: number;
  estoque?: number;
  ativo?: boolean;
  categoria?: string;
  primaryImage?: string | null; // miniatura
};

function normalizePath(val: string): string {
  const v = String(val).trim().replace(/\\/g, "/").replace(/^public\//i, "");
  if (/^https?:\/\//i.test(v)) return v;
  const m = v.match(/(?:^|\/)uploads\/(.+)$/i);
  if (m) return `/uploads/${m[1]}`;
  if (v.startsWith("/uploads/")) return v;
  if (v.startsWith("uploads/")) return `/${v}`;
  return `/uploads/${v.replace(/^\/+/, "")}`;
}

/** Avatar SVG de fallback com iniciais (data URI) */
function makeInitialsAvatar(nome: string): string {
  const initials = (nome || "Produto")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">
  <rect width="100%" height="100%" fill="#f3f4f6"/>
  <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
        font-family="Inter, Arial, sans-serif" font-size="34" fill="#9ca3af">${initials}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function normalizeProdutos(payload: any): Produto[] {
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
  return arr
    .map((p: any) => {
      const idRaw = p?.id ?? p?._id ?? p?.produtoId ?? p?.codigo ?? p?.uuid;
      const nomeRaw = p?.nome ?? p?.name ?? p?.titulo ?? p?.title ?? "Produto";
      const precoRaw = p?.preco ?? p?.price ?? p?.valor;
      const estoqueRaw = p?.estoque ?? p?.stock ?? p?.quantidade ?? p?.qtd;
      const ativoRaw =
        p?.ativo ??
        p?.isActive ??
        p?.enabled ??
        (String(p?.status || "").toLowerCase() === "ativo");
      const catRaw =
        p?.categoria?.nome ??
        p?.categoriaNome ??
        p?.categoria_name ??
        p?.categoriaId ??
        p?.categoryId ??
        p?.categoria ??
        p?.category ??
        "";

      // Determina a imagem principal
      let img: string | null = p?.primaryImage || null;
      if (!img) {
        const cands: any[] = [];
        if (p?.imagem) cands.push(p.imagem);
        if (Array.isArray(p?.imagens)) cands.push(...p.imagens);
        if (p?.imagens && typeof p.imagens === "string") cands.push(p.imagens);
        for (const c of cands) {
          const val =
            typeof c === "string"
              ? c
              : c?.url || c?.path || c?.src || c?.imagem || c?.nomeArquivo;
          if (!val) continue;
          img = normalizePath(String(val));
          break;
        }
      } else {
        img = normalizePath(String(img));
      }

      return {
        id: idRaw != null ? String(idRaw) : "",
        nome: String(nomeRaw),
        preco: precoRaw != null ? Number(precoRaw) : undefined,
        estoque: estoqueRaw != null ? Number(estoqueRaw) : undefined,
        ativo: Boolean(ativoRaw),
        categoria: catRaw != null ? String(catRaw) : "",
        primaryImage: img ?? null,
      };
    })
    .filter((p) => p.id !== "");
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
      const url = new URL(
        "/internal/superadmin/api/produtos",
        window.location.origin
      );
      if (q.trim()) url.searchParams.set("q", q.trim());

      const res = await fetch(url.toString(), {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      setData(normalizeProdutos(json));
    } catch {
      setErr("Não foi possível carregar os produtos.");
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      const res = await fetch(
        `/internal/superadmin/produtos/${encodeURIComponent(id)}/remover`,
        { method: "GET", credentials: "include" }
      );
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
                <th className="px-3 py-2 text-left">Imagem</th>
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
  {data.map((p) => {
    // avatar fallback com iniciais
    const fallback = makeInitialsAvatar(p.nome);

    // se vier absoluto (http/https) usamos direto; se vier relativo, será algo tipo "/uploads/abc.jpg"
    const isAbsolute = !!p.primaryImage && /^https?:\/\//i.test(p.primaryImage);
    const rel = !isAbsolute && p.primaryImage ? p.primaryImage : "";
    const firstSrc = p.primaryImage ? encodeURI(p.primaryImage) : fallback;
    const BACKEND = process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "";

    return (
      <tr key={p.id} className="border-t">
        <td className="px-3 py-2">
          <div className="h-12 w-12 rounded-lg overflow-hidden border bg-white flex items-center justify-center">
            <img
              src={firstSrc}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              data-try="next"             // etapa 1: via /uploads (rewrite)
              data-src-rel={rel}          // guarda o caminho relativo
              onError={(e) => {
                const img = e.currentTarget as HTMLImageElement;
                const tried = img.dataset.try;
                const relPath = img.dataset.srcRel || "";
                // 2ª tentativa: backend absoluto
                if (tried === "next" && relPath && BACKEND) {
                  img.src = encodeURI(`${BACKEND}${relPath}`);
                  img.dataset.try = "backend";
                  return;
                }
                // Fallback final: avatar com iniciais
                img.src = fallback;
                img.dataset.try = "fallback";
              }}
            />
          </div>
        </td>
        <td className="px-3 py-2">{p.id}</td>
        <td className="px-3 py-2">{p.nome}</td>
        <td className="px-3 py-2">{p.categoria || "-"}</td>
        <td className="px-3 py-2">
          {p.preco != null
            ? p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
            : "-"}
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
    );
  })}
</tbody>

            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs text-gray-500" colSpan={8}>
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
