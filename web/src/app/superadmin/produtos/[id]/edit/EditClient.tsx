/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Categoria = { id: string; nome: string };
type Produto = {
  id?: string | number;
  nome?: string;
  descricao?: string;
  preco?: number | string;
  estoque?: number | string;
  ativo?: boolean;
  categoriaId?: string | number | null;
  categoria?: { id?: string | number; nome?: string } | null;
  imagens?: any;
  imagem?: any;
};

function normalizeCategorias(data: any): Categoria[] {
  const candidates = [
    data,
    data?.categorias,
    data?.data,
    data?.items,
    data?.results,
    data?.rows,
    data?.content,
    data?.payload,
    Array.isArray(data?.categoria) ? data?.categoria : undefined,
  ].filter(Array.isArray) as any[][];

  const arr: any[] = candidates[0] || [];
  return arr
    .map((c: any) => {
      const idRaw =
        c?.id ??
        c?._id ??
        c?.idCategoria ??
        c?.categoriaId ??
        c?.value ??
        c?.slug ??
        c?.uuid ??
        c?.codigo;
      const nomeRaw =
        c?.nome ??
        c?.name ??
        c?.titulo ??
        c?.title ??
        c?.nomeCategoria ??
        c?.label ??
        c?.descricao ??
        c?.slug;

      return {
        id: idRaw != null ? String(idRaw) : "",
        nome: nomeRaw != null ? String(nomeRaw) : "Categoria",
      };
    })
    .filter((c) => c.id !== "");
}

function getMainImageUrl(p: Produto): string | null {
  // tenta encontrar um caminho relativo servível em /uploads/*
  const candidates: any[] = [];
  if (p.imagem) candidates.push(p.imagem);
  if (Array.isArray(p.imagens)) candidates.push(...p.imagens);
  if (p.imagens && typeof p.imagens === "string") candidates.push(p.imagens);

  for (const c of candidates) {
    const val =
      typeof c === "string"
        ? c
        : c?.url || c?.path || c?.src || c?.imagem || c?.nomeArquivo;
    if (!val) continue;
    // se já começar com http, devolve direto; se for relativo, use o rewrite /uploads/*
    if (/^https?:\/\//i.test(val)) return val;
    if (val.startsWith("/uploads/")) return val;
    if (val.includes("/uploads/")) return val.slice(val.indexOf("/uploads/"));
    // fallback: assume nome em /uploads
    return `/uploads/${val.replace(/^\/+/, "")}`;
  }
  return null;
}

export default function EditClient({ id }: { id: string }) {
  const router = useRouter();

  const [form, setForm] = useState<Produto>({
    nome: "",
    descricao: "",
    preco: "",
    estoque: "",
    categoriaId: "",
    ativo: true,
  });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catErr, setCatErr] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function setField<K extends keyof Produto>(k: K, v: Produto[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  // Carrega categorias
  async function loadCategorias() {
    setCatLoading(true);
    setCatErr(null);
    try {
      const res = await fetch("/api/categorias", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const norm = normalizeCategorias(data);
      setCategorias(norm);
      // define default se ainda não houver categoria
      setForm((f) =>
        !f.categoriaId && norm[0]?.id ? { ...f, categoriaId: norm[0].id } : f
      );
    } catch {
      setCatErr("Não foi possível carregar as categorias.");
      setCategorias([]);
    } finally {
      setCatLoading(false);
    }
  }

  useEffect(() => {
    loadCategorias();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefill do produto
  useEffect(() => {
    let canceled = false;
    (async () => {
      try {
        const res = await fetch(
          `/internal/superadmin/api/produtos/${encodeURIComponent(id)}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        );
        if (!res.ok) return;
        const data = await res.json();
        const p: Produto = data?.produto ?? data ?? {};
        if (canceled) return;

        const precoNorm =
          p.preco != null ? String(p.preco).replace(".", ",") : "";
        const estoqueNorm = p.estoque != null ? String(p.estoque) : "";

        setForm({
          nome: p.nome ?? "",
          descricao: p.descricao ?? "",
          preco: precoNorm,
          estoque: estoqueNorm,
          ativo:
            typeof p.ativo === "boolean"
              ? p.ativo
              : String((p as any)?.status ?? "").toLowerCase() !== "inativo",
          categoriaId:
            p.categoriaId != null
              ? String(p.categoriaId)
              : p.categoria?.id != null
              ? String(p.categoria.id)
              : "",
        });

        const img = getMainImageUrl(p);
        setPreview(img);
      } catch {
        // silencioso
      }
    })();
    return () => {
      canceled = true;
    };
  }, [id]);

  // Preview da imagem nova
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);

    try {
      const fd = new FormData();

      // normaliza preço para ponto decimal
      const preco =
        (form.preco ?? "")
          .toString()
          .replace(/\./g, "")
          .replace(",", ".") || "";

      if (form.nome) {
        fd.append("nome", String(form.nome));
        fd.append("name", String(form.nome));
        fd.append("titulo", String(form.nome));
        fd.append("title", String(form.nome));
      }
      if (form.descricao != null) {
        fd.append("descricao", String(form.descricao));
        fd.append("description", String(form.descricao));
      }
      if (preco !== "") {
        fd.append("preco", preco);
        fd.append("price", preco);
        fd.append("valor", preco);
      }
      if (form.estoque !== "") {
        fd.append("estoque", String(form.estoque));
        fd.append("stock", String(form.estoque));
      }
      if (form.categoriaId) {
        const v = String(form.categoriaId);
        fd.append("categoriaId", v);
        fd.append("categoria_id", v);
        fd.append("categoria", v);
        fd.append("idCategoria", v);
      }

      // ativo
      const ativoStr = form.ativo ? "true" : "false";
      fd.append("ativo", ativoStr);
      fd.append("isActive", ativoStr);
      fd.append("enabled", form.ativo ? "1" : "0");
      fd.append("status", form.ativo ? "ativo" : "inativo");
      fd.append("produtoAtivo", ativoStr);

      // imagem (no backend edição usa upload.single('imagem'))
      if (file) {
        fd.append("imagem", file);
      }

      const res = await fetch(
        `/internal/superadmin/produtos/${encodeURIComponent(id)}/edit`,
        {
          method: "POST",
          body: fd,
          credentials: "include",
        }
      );

      if (res.ok || (res.status >= 300 && res.status < 400)) {
        // sucesso: volta para a lista
        router.push("/superadmin/produtos");
        return;
      }

      let err = `❌ Falha ao atualizar (HTTP ${res.status}).`;
      try {
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const d = await res.json();
          err = d?.error || d?.message || err;
        } else {
          const txt = await res.text();
          if (txt) err = `${err}\n${txt.slice(0, 400)}`;
        }
      } catch {}
      setMsg(err);
    } catch {
      setMsg("❌ Erro de rede.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="p-8 max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold">Editar produto #{id}</h1>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        {/* Categoria */}
        <div>
          <label className="block text-sm font-medium">Categoria</label>
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2 bg-white"
            value={String(form.categoriaId ?? "")}
            onChange={(e) => setField("categoriaId", e.target.value)}
          >
            {catLoading && <option value="">Carregando...</option>}
            {!catLoading && catErr && <option value="">Erro ao carregar</option>}
            {!catLoading && !catErr && categorias.length === 0 && (
              <option value="">Nenhuma categoria encontrada</option>
            )}
            {!catLoading &&
              !catErr &&
              categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
          </select>
          {catErr && (
            <p className="mt-1 text-sm text-red-600">
              Não foi possível carregar as categorias.
            </p>
          )}
        </div>

        {/* Nome */}
        <div>
          <label className="block text-sm font-medium">Nome</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.nome ?? ""}
            onChange={(e) => setField("nome", e.target.value)}
            required
          />
        </div>

        {/* Descrição */}
        <div>
          <label className="block text-sm font-medium">Descrição</label>
          <textarea
            className="mt-1 w-full rounded-lg border px-3 py-2"
            rows={4}
            value={form.descricao ?? ""}
            onChange={(e) => setField("descricao", e.target.value)}
          />
        </div>

        {/* Preço + Estoque */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Preço</label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={String(form.preco ?? "")}
              onChange={(e) => setField("preco", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Estoque</label>
            <input
              type="number"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={String(form.estoque ?? "")}
              onChange={(e) => setField("estoque", e.target.value)}
            />
          </div>
        </div>

        {/* Ativo */}
        <div className="flex items-center gap-3">
          <input
            id="ativo"
            type="checkbox"
            className="h-4 w-4"
            checked={!!form.ativo}
            onChange={(e) => setField("ativo", e.target.checked)}
          />
          <label htmlFor="ativo" className="text-sm">
            Produto ativo
          </label>
        </div>

        {/* Imagem */}
        <div>
          <label className="block text-sm font-medium">Imagem</label>
          {preview && (
            <div className="mt-2">
              {/* se for /uploads/* seu next.config já faz rewrite */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Pré-visualização"
                className="h-28 w-28 object-cover rounded-lg border"
              />
            </div>
          )}
          <input
            type="file"
            accept="image/*"
            className="mt-2 w-full"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {msg && (
          <pre className="whitespace-pre-wrap rounded-lg border px-3 py-2 text-sm">
            {msg}
          </pre>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black"
          >
            {loading ? "Salvando..." : "Salvar alterações"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/superadmin/produtos")}
            className="rounded-xl border px-4 py-2.5"
          >
            Cancelar
          </button>
        </div>
      </form>
    </main>
  );
}
