/* eslint-disable prefer-const */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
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
  primaryImage?: string | null;
};

function normalizeCategorias(data: any): Categoria[] {
  const candidates = [
    data, data?.categorias, data?.data, data?.items, data?.results,
    data?.rows, data?.content, data?.payload,
    Array.isArray(data?.categoria) ? data?.categoria : undefined,
  ].filter(Array.isArray) as any[][];
  const arr: any[] = candidates[0] || [];
  return arr
    .map((c: any) => {
      const idRaw =
        c?.id ?? c?._id ?? c?.idCategoria ?? c?.categoriaId ??
        c?.value ?? c?.slug ?? c?.uuid ?? c?.codigo;
      const nomeRaw =
        c?.nome ?? c?.name ?? c?.titulo ?? c?.title ?? c?.nomeCategoria ??
        c?.label ?? c?.descricao ?? c?.slug;
      return { id: idRaw != null ? String(idRaw) : "", nome: nomeRaw != null ? String(nomeRaw) : "Categoria" };
    })
    .filter((c) => c.id !== "");
}

/** Normaliza qualquer caminho vindo do backend para algo servível pelo Next (/uploads/...) */
function normalizePath(val: string): string {
  let v = String(val).trim().replace(/\\/g, "/").replace(/^public\//i, "");
  if (/^https?:\/\//i.test(v)) return v;
  const m = v.match(/(?:^|\/)uploads\/(.+)$/i);
  if (m) return `/uploads/${m[1]}`;
  if (v.startsWith("/uploads/")) return v;
  if (v.startsWith("uploads/")) return `/${v}`;
  return `/uploads/${v.replace(/^\/+/, "")}`;
}

function getMainImageUrl(p: Produto): string | null {
  if (p.primaryImage && typeof p.primaryImage === "string") {
    return normalizePath(p.primaryImage);
  }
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
    return normalizePath(String(val));
  }
  return null;
}

/** Avatar SVG de fallback com iniciais (data URI) */
function makeInitialsAvatar(nome: string, size = 96): string {
  const initials = (nome || "Produto")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <rect width="100%" height="100%" fill="#f3f4f6"/>
  <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
        font-family="Inter, Arial, sans-serif" font-size="${Math.round(size*0.35)}" fill="#9ca3af">${initials}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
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
          { credentials: "include", cache: "no-store" }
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
          primaryImage: p.primaryImage ?? null,
        });

        setPreview(getMainImageUrl(p));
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

      const ativoStr = form.ativo ? "true" : "false";
      fd.append("ativo", ativoStr);
      fd.append("isActive", ativoStr);
      fd.append("enabled", form.ativo ? "1" : "0");
      fd.append("status", form.ativo ? "ativo" : "inativo");
      fd.append("produtoAtivo", ativoStr);

      // imagem (edição: upload.single('imagem'))
      if (file) fd.append("imagem", file);

      const res = await fetch(
        `/internal/superadmin/produtos/${encodeURIComponent(id)}/edit`,
        { method: "POST", body: fd, credentials: "include" }
      );

      if (res.ok || (res.status >= 300 && res.status < 400)) {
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

  // ==== Avatar com fallback Next -> Backend -> Iniciais ====
  const BACKEND = process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "";
  const avatarFallback = makeInitialsAvatar(form?.nome || `#${id}`, 96);

  // preview pode ser: blob:, http(s) absoluto, ou relativo (/uploads/..)
  const isAbs = !!preview && /^https?:\/\//i.test(preview);
  const isBlob = !!preview && /^blob:/i.test(preview || "");
  const relPreview = !!preview && !isAbs && !isBlob ? preview : "";
  const firstAvatarSrc = preview ? encodeURI(preview) : avatarFallback;

  return (
    <main className="p-8 max-w-3xl mx-auto">
      {/* Cabeçalho com avatar (foto de perfil) */}
      <div className="flex items-center gap-4">
        <div className="h-24 w-24 rounded-full overflow-hidden border bg-white flex items-center justify-center">
          <img
            src={firstAvatarSrc}
            alt="Imagem do produto"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            data-try="next"
            data-src-rel={relPreview || ""}
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              const tried = img.dataset.try;
              const relPath = img.dataset.srcRel || "";
              // 2ª tentativa: backend absoluto (só faz sentido se preview era relativo)
              if (tried === "next" && relPath && BACKEND) {
                img.src = encodeURI(`${BACKEND}${relPath}`);
                img.dataset.try = "backend";
                return;
              }
              // Fallback final: avatar com iniciais
              img.src = avatarFallback;
              img.dataset.try = "fallback";
            }}
          />
        </div>
        <div>
          <h1 className="text-2xl font-semibold leading-tight">
            {form?.nome ? `Editar: ${form.nome}` : `Editar produto #${id}`}
          </h1>
          <p className="text-sm text-gray-500">
            Atualize os dados do produto, incluindo a imagem de perfil.
          </p>
        </div>
      </div>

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

        {/* Imagem (apenas input; preview já está no avatar) */}
        <div>
          <label className="block text-sm font-medium">Imagem (perfil)</label>
          <input
            type="file"
            accept="image/*"
            className="mt-2 w-full"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <p className="mt-1 text-xs text-gray-500">
            A imagem selecionada substituirá a atual.
          </p>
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
