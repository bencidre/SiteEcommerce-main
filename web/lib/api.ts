/* eslint-disable @typescript-eslint/no-explicit-any */
// src/lib/api.ts
const isBrowser = typeof window !== "undefined";
// Em SSR use URL absoluta do próprio Next (NÃO use headers(); pegue do .env)
const BASE = isBrowser ? "" : (process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001");

async function getJSON<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${BASE}${path}`;
  const res = await fetch(url, { ...init, cache: "no-store" });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} em ${url} -> ${text}`);
  }
  return res.json();
}

export async function listCategorias() {
  return getJSON<{ categorias: any[] }>("/api/categorias");
}
export async function listProdutos() {
  return getJSON<{ produtos: any[] }>("/api/produtos");
}
export async function getProduto(id: string | number) {
  return getJSON<{ produto: any }>(`/api/produtos/${id}`);
}
