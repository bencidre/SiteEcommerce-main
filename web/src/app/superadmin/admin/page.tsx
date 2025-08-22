// src/app/superadmin/admin/page.tsx
"use client";

import { useState } from "react";

const ADMIN_ORIGIN =
  process.env.NEXT_PUBLIC_ADMIN_ORIGIN || "http://localhost:3000";

export default function AdminHome() {
  const [editId, setEditId] = useState("");
  const [search, setSearch] = useState("");

  function goCreate() {
    window.location.href = `${ADMIN_ORIGIN}/superadmin/produtos/criar`;
  }

  function goEdit(e?: React.FormEvent) {
    e?.preventDefault();
    const id = editId.trim();
    if (!id) return;
    window.location.href = `${ADMIN_ORIGIN}/superadmin/produtos/${encodeURIComponent(
      id
    )}/edit`;
  }

  function goConsult(e?: React.FormEvent) {
    e?.preventDefault();
    // Envia ambos os parâmetros comuns (q/busca) para cobrir variações no backend
    const url = new URL(`${ADMIN_ORIGIN}/superadmin/produtos`);
    if (search.trim()) {
      url.searchParams.set("q", search.trim());
      url.searchParams.set("busca", search.trim());
    }
    window.location.href = url.toString();
  }

  return (
    <main className="p-8">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard do Superusuário</h1>
      </header>

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Criar produto */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium">Criar produto</h2>
          <p className="mt-1 text-sm text-gray-600">
            Cadastre um novo produto no catálogo.
          </p>
          <button
            onClick={goCreate}
            className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black"
          >
            Ir para criação
          </button>
        </div>

        {/* Editar produto */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium">Editar produto</h2>
          <p className="mt-1 text-sm text-gray-600">
            Informe o ID do produto para editar.
          </p>
          <form onSubmit={goEdit} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="ID do produto"
              value={editId}
              onChange={(e) => setEditId(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-gray-900/10"
              aria-label="ID do produto"
              required
            />
            <button
              type="submit"
              className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black"
            >
              Editar
            </button>
          </form>
        </div>

        {/* Consultar produto */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium">Consultar produto</h2>
          <p className="mt-1 text-sm text-gray-600">
            Pesquise por nome, SKU ou deixe em branco para listar todos.
          </p>
          <form onSubmit={goConsult} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-gray-900/10"
              aria-label="Busca de produtos"
            />
            <button
              type="submit"
              className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black"
            >
              Consultar
            </button>
          </form>
          <div className="mt-3 text-xs text-gray-500">
            Dica: você também pode acessar diretamente{" "}
            <code className="rounded bg-gray-100 px-1 py-0.5">
              {ADMIN_ORIGIN}/superadmin/produtos
            </code>
            .
          </div>
        </div>
      </section>
    </main>
  );
}
