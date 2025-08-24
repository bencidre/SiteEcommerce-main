// src/app/superadmin/admin/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminHome() {
  const router = useRouter();
  const [editId, setEditId] = useState("");
  const [search, setSearch] = useState("");

  // ➜ página Next de criação
  function goCreate() {
    router.push("/superadmin/produtos/criar");
  }

  // ➜ edição dentro do Next
  function goEdit(e?: React.FormEvent) {
    e?.preventDefault();
    const id = editId.trim();
    if (!id) return;
    router.push(`/superadmin/produtos/${encodeURIComponent(id)}/edit`);
  }

  // ➜ consulta agora vai para a lista do Next
  function goConsult(e?: React.FormEvent) {
    e?.preventDefault();
    const q = search.trim();
    const qs = q ? `?q=${encodeURIComponent(q)}` : "";
    router.push(`/superadmin/produtos${qs}`);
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

        {/* Consultar produto (vai para a lista do Next) */}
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
            <button
              type="button"
              onClick={() => router.push("/superadmin/produtos")}
              className="rounded-xl border px-4 py-2.5 hover:bg-gray-50"
              title="Abrir lista completa"
            >
              Abrir lista
            </button>
          </form>
        </div>
      </section>

      {/* Categorias */}
      <section className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium">Criar categoria</h2>
          <p className="mt-1 text-sm text-gray-600">
            Cadastre uma nova categoria com nome, descrição e imagem.
          </p>
          <button
            onClick={() => router.push("/superadmin/categorias/criar")}
            className="mt-4 rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black"
          >
            Ir para criação
          </button>
        </div>

        {/* (Opcional) Quando tivermos a página, ligar este card */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm opacity-90">
          <h2 className="text-lg font-medium">Listar categorias</h2>
          <p className="mt-1 text-sm text-gray-600">
            Visualize e gerencie categorias (podemos implementar depois).
          </p>
          <button
            onClick={() => router.push("/superadmin/categorias")}
            className="mt-4 rounded-xl border px-4 py-2.5 hover:bg-gray-50"
          >
            Abrir lista
          </button>
        </div>
      </section>
    </main>
  );
}
