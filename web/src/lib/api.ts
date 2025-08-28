/* eslint-disable @typescript-eslint/no-explicit-any */

// ====== Tipos públicos ======
export type Categoria = {
  id: number;
  nome: string;
  imagem?: string | null;
};

export type Produto = {
  id: number;
  nome: string;
  descricao?: string | null;
  valor?: number | null;
  imagem?: string | null;
  quantidade?: number | null;
  categoria_id?: number | null;
  categoria?: Categoria | null;
};

// ====== Base URL (SSR vs Browser) ======
const isBrowser = typeof window !== "undefined";

// Ordem de preferência:
// BACKEND_URL (server) -> NEXT_PUBLIC_BACKEND_URL (server/client) -> localhost:3000
const SERVER_BASE =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://localhost:3000";

// No browser usamos path relativo (para o rewrite do Next). No servidor usamos base absoluta.
const BASE = isBrowser ? "" : SERVER_BASE;

// ====== Helper de fetch ======
async function getJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${BASE}${path}`;
  const res = await fetch(url, { ...init, cache: "no-store" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} em ${url} -> ${text}`);
  }
  return res.json() as Promise<T>;
}

// ====== Normalizadores (aceitam array direto ou objeto envelopado) ======
function normalizeArray<T = any>(data: any, key: string): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && Array.isArray(data[key])) return data[key] as T[];
  return [];
}
function normalizeObject<T = any>(data: any, key: string): T | null {
  if (data && typeof data === "object") {
    if (data[key]) return data[key] as T;
    return data as T;
  }
  return null;
}

// ====== APIs ======
export async function listCategorias(): Promise<Categoria[]> {
  const data = await getJSON<any>("/api/categorias");
  return normalizeArray<Categoria>(data, "categorias");
}

export async function listPromocoes() {
  const base = process.env.NEXT_PUBLIC_FRONT_ORIGIN ?? "";
  const res = await fetch(`${base}/api/products/on-sale`, { cache: "no-store" });
  if (!res.ok) return { produtos: [] };
  const json = await res.json();
  return { produtos: json.products }; // mantém o mesmo shape que você usa na Home
}

export async function salvarPromocao(id: number, payload: {
  emPromocao: boolean;
  descontoPercent?: number | null;
  promoIniciaEm?: string | null;
  promoTerminaEm?: string | null;
}) {
  const res = await fetch(`/api/produtos/${id}/promocao`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(t || "Falha ao salvar promoção");
  }
  return res.json();
}

export async function listProdutos(): Promise<Produto[]> {
  const data = await getJSON<any>("/api/produtos");
  return normalizeArray<Produto>(data, "produtos");
}

export async function getProduto(id: string | number): Promise<Produto | null> {
  const data = await getJSON<any>(`/api/produtos/${id}`);
  return normalizeObject<Produto>(data, "produto");
}

/**
 * Tenta buscar /api/categorias/:id. Se não houver esse endpoint,
 * faz um fallback: lê todas as categorias e produtos e monta o objeto.
 */
export async function getCategoria(
  id: string | number
): Promise<(Categoria & { produtos?: Produto[] }) | null> {
  // 1) Tenta endpoint dedicado
  try {
    const data = await getJSON<any>(`/api/categorias/${id}`);
    const cat = normalizeObject<Categoria>(data, "categoria");
    if (cat) return cat as Categoria & { produtos?: Produto[] };
  } catch {
    // prossegue para o fallback
  }

  // 2) Fallback (monta categoria + seus produtos)
  const [categorias, produtos] = await Promise.all([
    listCategorias().catch<Categoria[]>(() => []),
    listProdutos().catch<Produto[]>(() => []),
  ]);

  const cid = typeof id === "string" ? parseInt(id, 10) : id;
  const categoria = categorias.find((c) => Number(c.id) === Number(cid));
  if (!categoria) return null;

  const produtosDaCategoria = produtos.filter(
    (p) =>
      Number(p.categoria_id) === Number(cid) ||
      Number(p?.categoria?.id) === Number(cid)
  );

  return { ...categoria, produtos: produtosDaCategoria };
}

/* ============================================================
 * 🔽 PERFIL 🔽
 * Contrato explícito para os endpoints usados no ProfileForm:
 *   - GET  /api/site/profile
 *   - PUT  /api/site/profile
 * Usa getJSON + BASE (SSR/CSR) e mantém credenciais no browser.
 * ============================================================ */

export type Perfil = {
  id?: string | number | null;
  nome?: string | null;
  email?: string | null;
  cpf?: string | null;
  celular?: string | null;
  cep?: number | string | null;
  endereco?: string | null;
  numero?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
};

export type ProfileResponse = { user: Perfil | null };

export async function getProfile(): Promise<ProfileResponse> {
  // aceita tanto { user: {...} } quanto {...} direto
  const data = await getJSON<any>("/api/site/profile", {
    credentials: "include",
  });
  const user = normalizeObject<Perfil>(data, "user");
  return { user };
}

export async function updateProfile(
  payload: Partial<Perfil>
): Promise<ProfileResponse> {
  const data = await getJSON<any>("/api/site/profile", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload ?? {}),
  });
  const user = normalizeObject<Perfil>(data, "user");
  return { user };
}
