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

// ====== Helpers de URL/fetch ======
function serverBase() {
  return (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "http://localhost:3000"
  );
}

function makeUrl(pathOrUrl: string) {
  // Se já for absoluta, retorna como está
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  // No servidor, precisa ser absoluta
  if (typeof window === "undefined") return `${serverBase()}${pathOrUrl}`;
  // No browser, pode ser relativa (Next rewrite cuida)
  return pathOrUrl;
}

async function getJSON<T>(pathOrUrl: string, init?: RequestInit): Promise<T> {
  const url = makeUrl(pathOrUrl);
  const res = await fetch(url, { ...init, cache: "no-store" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} em ${url} -> ${text}`);
  }
  return res.json() as Promise<T>;
}

// ====== Normalizadores ======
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

/** Lista promoções do backend: GET /api/promocoes?active=1&limit=24 */
export async function listPromocoes(limit = 24) {
  // 1) Tenta endpoint dedicado do backend (quando existir)
  try {
    const data = await getJSON<any>(`/api/products/on-sale?active=1&limit=${limit}`);
    const produtos: any[] = Array.isArray(data)
      ? data
      : data.products ?? data.produtos ?? data.items ?? [];
    return { produtos };
  } catch {
    // 2) Fallback: lê todos e filtra por promoção ativa
    const all = await getJSON<any>("/api/produtos");
    const arr: any[] = Array.isArray(all) ? all : all.produtos ?? all.items ?? [];
    const now = Date.now();

    const isActive = (p: any) => {
      if (!p?.emPromocao) return false;
      const start = p?.promoIniciaEm ? new Date(p.promoIniciaEm).getTime() : null;
      const end   = p?.promoTerminaEm ? new Date(p.promoTerminaEm).getTime() : null;
      if (start && now < start) return false;
      if (end && now > end) return false;
      return true;
    };

    const produtos = arr.filter(isActive).slice(0, limit);
    return { produtos };
  }
}

/* FAVORITOS */
export async function listFavoritos() {
  const res = await fetch("/api/favoritos", { cache: "no-store", credentials: "include" });
  if (!res.ok) return { produtos: [], favoritos: [] };
  return res.json();
}
export async function addFavorito(produtoId: number) {
  const res = await fetch(`/api/favoritos/${produtoId}`, { method: "POST", credentials: "include" });
  if (!res.ok) throw new Error("Falha ao favoritar");
  return res.json();
}
export async function removeFavorito(produtoId: number) {
  const res = await fetch(`/api/favoritos/${produtoId}`, { method: "DELETE", credentials: "include" });
  if (!res.ok) throw new Error("Falha ao desfavoritar");
  return res.json();
}

/* COMPRAS */
export async function listMinhasCompras() {
  const res = await fetch("/api/me/pedidos", { cache: "no-store", credentials: "include" });
  if (!res.ok) return { pedidos: [] };
  return res.json();
}
export async function recomprarPedido(pedidoId: number) {
  const res = await fetch(`/api/me/pedidos/${pedidoId}/recomprar`, { method: "POST", credentials: "include" });
  if (!res.ok) throw new Error("Não foi possível recomprar");
  return res.json(); // { items: [{id,nome,imagem,valor(qtd em centavos),qtd}] }
}



export async function salvarPromocao(id: number, payload: {
  emPromocao: boolean;
  descontoPercent?: number | null;
  promoIniciaEm?: string | null;
  promoTerminaEm?: string | null;
}) {
  const res = await fetch(makeUrl(`/api/produtos/${id}/promocao`), {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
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
 * Tenta /api/categorias/:id; se não houver, faz fallback lendo tudo.
 */
export async function getCategoria(
  id: string | number
): Promise<(Categoria & { produtos?: Produto[] }) | null> {
  try {
    const data = await getJSON<any>(`/api/categorias/${id}`);
    const cat = normalizeObject<Categoria>(data, "categoria");
    if (cat) return cat as Categoria & { produtos?: Produto[] };
  } catch {
    // fallback
  }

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
 * Endpoints:
 *   - GET  /api/site/profile
 *   - PUT  /api/site/profile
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
