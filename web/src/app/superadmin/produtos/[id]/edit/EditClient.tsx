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

  // 🔥 Promoção (novos campos – opcionais)
  emPromocao?: boolean | null;
  descontoPercent?: number | string | null;
  promoIniciaEm?: string | Date | null;
  promoTerminaEm?: string | Date | null;
};

// Se definir NEXT_PUBLIC_BACKEND_ORIGIN (ex.: http://localhost:3000),
// chamamos o backend direto (útil quando o rewrite do Next não está ativo).
const API_ORIGIN =
  (process.env.NEXT_PUBLIC_BACKEND_ORIGIN || "").replace(/\/+$/, "");

const apiUrl = (path: string) =>
  API_ORIGIN ? `${API_ORIGIN}${path}` : path;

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

// Helpers de promoção
function toInputDateTimeLocal(d?: string | Date | null): string {
  if (!d) return "";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return "";
  // Monta yyyy-MM-ddTHH:mm no FUSO LOCAL (compatível com <input type="datetime-local">)
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = dt.getFullYear();
  const mm = pad(dt.getMonth() + 1);
  const dd = pad(dt.getDate());
  const hh = pad(dt.getHours());
  const mi = pad(dt.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}
function clampPercent(n: number) {
  return Math.max(1, Math.min(90, Math.round(n)));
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
    // promo defaults
    emPromocao: false,
    descontoPercent: "",
    promoIniciaEm: null,
    promoTerminaEm: null,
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
  }, []);

  // Prefill do produto (incluindo promoção)
  useEffect(() => {
    let canceled = false;
    (async () => {
      try {
        // 1) Produto base (superadmin)
        const res = await fetch(
          `/internal/superadmin/api/produtos/${encodeURIComponent(id)}`,
          { credentials: "include", cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          const p: Produto = data?.produto ?? data ?? {};
          if (canceled) return;

          const precoNorm = p.preco != null ? String(p.preco).replace(".", ",") : "";
          const estoqueNorm = p.estoque != null ? String(p.estoque) : "";

          // tolera vários nomes vindos do backend
          const emPromocao =
            typeof p.emPromocao === "boolean"
              ? p.emPromocao
              : Boolean((data?.produto ?? data)?.em_promocao ?? (data?.produto ?? data)?.onSale ?? (data?.produto ?? data)?.promocao);

          const descontoPercentRaw =
            p.descontoPercent ??
            (data?.produto ?? data)?.desconto_percent ??
            (data?.produto ?? data)?.percentual ??
            (data?.produto ?? data)?.discount;

          const promoIniciaEm =
            p.promoIniciaEm ??
            (data?.produto ?? data)?.promo_inicia_em ??
            (data?.produto ?? data)?.saleStartsAt ??
            null;

          const promoTerminaEm =
            p.promoTerminaEm ??
            (data?.produto ?? data)?.promo_termina_em ??
            (data?.produto ?? data)?.saleEndsAt ??
            null;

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

            // promo (pode ser sobreposto pelo GET abaixo)
            emPromocao,
            descontoPercent: descontoPercentRaw ?? "",
            promoIniciaEm: toInputDateTimeLocal(promoIniciaEm),
            promoTerminaEm: toInputDateTimeLocal(promoTerminaEm),
          });

          setPreview(getMainImageUrl(p));
        }

        // 2) Promo (Prisma) — fonte da verdade (via /api ou backend direto)
        const promoRes = await fetch(
          apiUrl(`/api/produtos/${encodeURIComponent(id)}/promocao`),
          { cache: "no-store", credentials: API_ORIGIN ? "include" : "same-origin" }
        );

        if (promoRes.ok) {
          const pr = await promoRes.json();
          // seu backend retorna o objeto direto; ainda toleramos `{ produto: {...} }`
          const promo = pr?.produto ?? pr ?? {};
          if (!canceled) {
            setForm((f) => ({
              ...f,
              emPromocao: !!promo.emPromocao,
              descontoPercent: promo.descontoPercent ?? (f.descontoPercent ?? ""),
              promoIniciaEm: promo.promoIniciaEm ? toInputDateTimeLocal(promo.promoIniciaEm) : (f.promoIniciaEm ?? ""),
              promoTerminaEm: promo.promoTerminaEm ? toInputDateTimeLocal(promo.promoTerminaEm) : (f.promoTerminaEm ?? ""),
            }));
          }
        }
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

      // normaliza preço (reais -> número) e gera centavos
      const precoStr = (form.preco ?? "").toString();
      const precoNum = Number(precoStr.replace(/\./g, "").replace(",", "."));
      const valorCentavos = Number.isFinite(precoNum) ? Math.round(precoNum * 100) : 0;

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

      // 🔧 Fonte da verdade: centavos (INT) – SEMPRE enviar
      fd.append("valor", String(valorCentavos));
      fd.append("valor_centavos", String(valorCentavos));
      fd.append("priceCents", String(valorCentavos));
      fd.append("preco_cents", String(valorCentavos));

      // 🔧 Compat: enviar reais SEM MILHAR e com 2 casas
      const precoUS = Number.isFinite(precoNum) ? precoNum.toFixed(2) : "0.00"; // "1234.00"
      const precoBR = precoUS.replace(".", ",");                                // "1234,00"
      fd.append("preco", precoBR);   // se o backend lê pt-BR
      fd.append("price", precoUS);   // se o backend lê en-US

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

      // (Opcional) Promo nos aliases do superadmin — não confiamos nisso para persistir
      const emPromocao = !!form.emPromocao;
      const pctStr = String(form.descontoPercent ?? "").trim();

      fd.append("emPromocao", emPromocao ? "true" : "false");
      fd.append("em_promocao", emPromocao ? "1" : "0");
      fd.append("onSale", emPromocao ? "true" : "false");
      fd.append("promocao", emPromocao ? "true" : "false");

      if (emPromocao) {
        if (pctStr === "" || isNaN(Number(pctStr))) {
          setMsg("❌ Informe o percentual de desconto (1 a 90).");
          setLoading(false);
          return;
        }
        const pct = clampPercent(Number(pctStr));
        fd.append("descontoPercent", String(pct));
        fd.append("desconto_percent", String(pct));
        fd.append("percentual", String(pct));
        fd.append("discount", String(pct));

        const startsISO = form.promoIniciaEm ? new Date(form.promoIniciaEm as string).toISOString() : "";
        const endsISO = form.promoTerminaEm ? new Date(form.promoTerminaEm as string).toISOString() : "";

        if (startsISO) {
          fd.append("promoIniciaEm", startsISO);
          fd.append("promo_inicia_em", startsISO);
          fd.append("saleStartsAt", startsISO);
          fd.append("startsAt", startsISO);
        }
        if (endsISO) {
          fd.append("promoTerminaEm", endsISO);
          fd.append("promo_termina_em", endsISO);
          fd.append("saleEndsAt", endsISO);
          fd.append("endsAt", endsISO);
        }
      } else {
        fd.append("descontoPercent", "");
        fd.append("promoIniciaEm", "");
        fd.append("promoTerminaEm", "");
      }

      // imagem (edição: upload.single('imagem'))
      if (file) fd.append("imagem", file);

      // 1) Salva no superadmin
      const res = await fetch(
        `/internal/superadmin/produtos/${encodeURIComponent(id)}/edit`,
        { method: "POST", body: fd, credentials: "include" }
      );

      const okSuper = res.ok || (res.status >= 300 && res.status < 400);
      if (!okSuper) {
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
        setLoading(false);
        return;
      }

      // 2) Persiste a promoção no Prisma (fonte da verdade)
      try {
        const payloadPromo: {
          emPromocao: boolean;
          descontoPercent: number | null;
          promoIniciaEm: string | null;
          promoTerminaEm: string | null;
        } = {
          emPromocao: !!form.emPromocao,
          descontoPercent: form.emPromocao ? Number(form.descontoPercent ?? 0) : null,
          promoIniciaEm: form.emPromocao && form.promoIniciaEm ? new Date(String(form.promoIniciaEm)).toISOString() : null,
          promoTerminaEm: form.emPromocao && form.promoTerminaEm ? new Date(String(form.promoTerminaEm)).toISOString() : null,
        };

        if (payloadPromo.emPromocao) {
          if (payloadPromo.descontoPercent == null) {
            throw new Error("descontoPercent é obrigatório quando a promoção está ativa.");
          }
          payloadPromo.descontoPercent = clampPercent(payloadPromo.descontoPercent);
        }

        const resp = await fetch(apiUrl(`/api/produtos/${encodeURIComponent(id)}/promocao`), {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payloadPromo),
          credentials: API_ORIGIN ? "include" : "same-origin",
        });

        if (!resp.ok) {
          const t = await resp.text().catch(() => "");
          setMsg(`⚠️ Produto salvo, mas a promoção não foi persistida: ${t || "erro"}`);
        }
      } catch (e: any) {
        setMsg(`⚠️ Produto salvo, mas a promoção não foi persistida: ${e?.message || e}`);
      }

      router.push("/superadmin/produtos");
    } catch {
      setMsg("❌ Erro de rede.");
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
            Atualize os dados do produto, incluindo promoções e imagem de perfil.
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

        {/* 🔥 Promoção */}
        <div className="grid gap-3 rounded-lg border p-4 bg-gray-50">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!form.emPromocao}
              onChange={(e) => setField("emPromocao", e.target.checked)}
            />
            <span className="text-sm font-medium">Ativar promoção</span>
          </label>

          {form.emPromocao && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium">Percentual (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={String(form.descontoPercent ?? "")}
                    onChange={(e) => setField("descontoPercent", e.target.value)}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Aceita de 1 a 90.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium">Início</label>
                  <input
                    type="datetime-local"
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={String(form.promoIniciaEm ?? "")}
                    onChange={(e) => setField("promoIniciaEm", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium">Fim</label>
                  <input
                    type="datetime-local"
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={String(form.promoTerminaEm ?? "")}
                    onChange={(e) => setField("promoTerminaEm", e.target.value)}
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500">
                Se não definir datas, a promoção fica ativa imediatamente.
              </p>
            </>
          )}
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
