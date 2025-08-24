/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation"; // ✅ import

type Categoria = { id: string; nome: string };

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

export default function Page() {
  const router = useRouter(); // ✅

  const [form, setForm] = useState({
    nome: "",
    descricao: "",
    preco: "",
    estoque: "",
    categoriaId: "",
    ativo: true,
  });
  const [files, setFiles] = useState<FileList | null>(null);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catErr, setCatErr] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function setField<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function loadCategorias() {
    setCatLoading(true);
    setCatErr(null);
    try {
      const res = await fetch("/api/categorias", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const norm = normalizeCategorias(data);

      setCategorias(norm);
      if (norm.length && !form.categoriaId) {
        setForm((f) => ({ ...f, categoriaId: norm[0].id }));
      }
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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      // limites simples p/ evitar 413
      const MAX_EACH = 5 * 1024 * 1024;
      const MAX_TOTAL = 15 * 1024 * 1024;
      if (files && files.length) {
        let total = 0;
        for (const f of Array.from(files)) {
          if (f.size > MAX_EACH) {
            setLoading(false);
            setMsg("Arquivo maior que 5MB");
            return;
          }
          total += f.size;
        }
        if (total > MAX_TOTAL) {
          setLoading(false);
          setMsg("Total de imagens maior que 15MB");
          return;
        }
      }

      const fd = new FormData();
      const preco = (form.preco || "").replace(",", ".");

      // envia com sinônimos p/ casar com o controller
      const alias = (key: string, value?: string) => {
        if (!value) return;
        switch (key) {
          case "nome":
            fd.append("nome", value);
            fd.append("name", value);
            fd.append("titulo", value);
            fd.append("title", value);
            break;
          case "descricao":
            fd.append("descricao", value);
            fd.append("description", value);
            fd.append("desc", value);
            break;
          case "preco":
            fd.append("preco", value);
            fd.append("price", value);
            fd.append("valor", value);
            break;
          case "estoque":
            fd.append("estoque", value);
            fd.append("stock", value);
            fd.append("quantidade", value);
            fd.append("qtd", value);
            break;
          case "categoriaId":
            fd.append("categoriaId", value);
            fd.append("categoria_id", value);
            fd.append("categoria", value);
            fd.append("idCategoria", value);
            break;
        }
      };

      alias("nome", form.nome);
      alias("descricao", form.descricao);
      alias("preco", preco);
      alias("estoque", form.estoque);
      alias("categoriaId", form.categoriaId);

      // produto ativo
      const ativoStr = form.ativo ? "true" : "false";
      fd.append("ativo", ativoStr);
      fd.append("isActive", ativoStr);
      fd.append("enabled", form.ativo ? "1" : "0");
      fd.append("status", form.ativo ? "ativo" : "inativo");
      fd.append("produtoAtivo", ativoStr);

      if (files)
        Array.from(files).forEach((f) => {
          fd.append("imagens", f);
          fd.append("imagem", f);
        });

      const res = await fetch("/internal/superadmin/produtos/criar", {
        method: "POST",
        body: fd,
        credentials: "include",
      });

      if (res.status >= 200 && res.status < 400) {
        // ✅ redireciona para a lista do Next
        setLoading(false);
        router.push("/superadmin/produtos");
        return;
      }

      let err = `❌ Falha ao criar produto (HTTP ${res.status}).`;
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
      <h1 className="text-2xl font-semibold">Criar produto</h1>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <div>
          <label className="block text-sm font-medium">Nome</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.nome}
            onChange={(e) => setField("nome", e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium">Descrição</label>
          <textarea
            className="mt-1 w-full rounded-lg border px-3 py-2"
            rows={4}
            value={form.descricao}
            onChange={(e) => setField("descricao", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium">Preço</label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={form.preco}
              onChange={(e) => setField("preco", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Estoque</label>
            <input
              type="number"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={form.estoque}
              onChange={(e) => setField("estoque", e.target.value)}
            />
          </div>
        </div>

        {/* Categoria SEM botão recarregar */}
        <div>
          <label className="block text-sm font-medium">Categoria</label>
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2 bg-white"
            value={form.categoriaId}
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

        {/* Produto ativo */}
        <div className="flex items-center gap-3">
          <input
            id="ativo"
            type="checkbox"
            className="h-4 w-4"
            checked={form.ativo}
            onChange={(e) => setField("ativo", e.target.checked)}
          />
          <label htmlFor="ativo" className="text-sm">
            Produto ativo
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium">Imagens (múltiplas)</label>
          <input
            type="file"
            multiple
            accept="image/*"
            className="mt-1 w-full"
            onChange={(e) => {
              const sel = e.target.files;
              if (!sel || !sel.length) {
                setFiles(null);
                return;
              }
              const MAX_EACH = 5 * 1024 * 1024;
              const MAX_TOTAL = 15 * 1024 * 1024;
              let total = 0;
              for (const f of Array.from(sel)) {
                if (f.size > MAX_EACH) {
                  setMsg("Arquivo maior que 5MB");
                  e.target.value = "";
                  return;
                }
                total += f.size;
              }
              if (total > MAX_TOTAL) {
                setMsg("Total de imagens maior que 15MB");
                e.target.value = "";
                return;
              }
              setMsg(null);
              setFiles(sel);
            }}
          />
        </div>

        {msg && (
          <pre className="whitespace-pre-wrap rounded-lg border px-3 py-2 text-sm">
            {msg}
          </pre>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black w-fit"
        >
          {loading ? "Enviando..." : "Criar produto"}
        </button>
      </form>
    </main>
  );
}
