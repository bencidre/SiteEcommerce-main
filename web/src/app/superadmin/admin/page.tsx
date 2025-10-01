"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminHome() {
  const router = useRouter();
  const [editId, setEditId] = useState("");
  const [search, setSearch] = useState("");

  // estilos reutilizáveis (altura e tipografia iguais)
  const controlH = "h-11"; // 44px — deixa tudo alinhado
  const btnPrimary =
    `inline-flex items-center justify-center ${controlH} px-4 rounded-xl bg-black text-white hover:bg-black/90 focus:outline-none focus:ring-2 focus:ring-black/20 transition whitespace-nowrap text-sm`;
  const inputBase =
    `${controlH} w-full rounded-xl border px-3 text-sm outline-none focus:ring-2 focus:ring-black/10`;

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

      {/* Cards com alturas alinhadas (botões no rodapé) */}
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Criar produto */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm grid grid-rows-[auto_1fr_auto] gap-3 min-h-[200px]">
          <div>
            <h2 className="text-lg font-medium">Criar produto</h2>
            <p className="mt-1 text-sm text-gray-600">
              Cadastre um novo produto no catálogo.
            </p>
          </div>
          <div />{/* spacer */}
          <div className="flex">
            <button onClick={goCreate} className={btnPrimary}>
              Ir para criação
            </button>
          </div>
        </div>

        {/* Editar produto */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm grid grid-rows-[auto_1fr_auto] gap-3 min-h-[200px]">
          <div>
            <h2 className="text-lg font-medium">Editar produto</h2>
            <p className="mt-1 text-sm text-gray-600">
              Informe o ID do produto para editar.
            </p>
          </div>
          <div />{/* spacer */}
          <form onSubmit={goEdit} className="flex items-stretch gap-2">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="ID do produto"
              value={editId}
              onChange={(e) => setEditId(e.target.value)}
              className={inputBase}
              aria-label="ID do produto"
              required
            />
            <button type="submit" className={btnPrimary}>
              Editar
            </button>
          </form>
        </div>

        {/* Consultar produto — mesma altura */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm grid grid-rows-[auto_1fr_auto] gap-3 min-h-[200px]">
          <div>
            <h2 className="text-lg font-medium">Consultar produto</h2>
            <p className="mt-1 text-sm text-gray-600">
              Pesquise por nome, SKU ou deixe em branco para listar todos.
            </p>
          </div>
          <div />{/* spacer */}
          <form onSubmit={goConsult} className="flex items-stretch gap-2">
            <input
              type="text"
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={inputBase}
              aria-label="Busca de produtos"
            />
            <button type="submit" className={btnPrimary}>
              Consultar
            </button>
            <button
              type="button"
              onClick={() => router.push("/superadmin/produtos")}
              className={btnPrimary}
              title="Abrir lista completa"
            >
              Abrir lista
            </button>
          </form>
        </div>

        {/* NOVO: Pedidos dos clientes */}
        <div className="rounded-2xl border bg-white p-5 shadow-sm grid grid-rows-[auto_1fr_auto] gap-3 min-h-[200px] sm:col-span-2 lg:col-span-1">
          <div>
            <h2 className="text-lg font-medium">Pedidos dos clientes</h2>
            <p className="mt-1 text-sm text-gray-600">
              Acompanhe pedidos e marque como <em>despachado</em>.
            </p>
          </div>
          <div />{/* spacer */}
          <div className="flex">
            <button
              onClick={() => router.push("/superadmin/admin/pedidos")}
              className={btnPrimary}
            >
              Abrir pedidos
            </button>
          </div>
        </div>
      </section>

      {/* Categorias */}
      <section className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border bg-white p-5 shadow-sm grid grid-rows-[auto_1fr_auto] gap-3 min-h-[200px]">
          <div>
            <h2 className="text-lg font-medium">Criar categoria</h2>
            <p className="mt-1 text-sm text-gray-600">
              Cadastre uma nova categoria (somente nome).
            </p>
          </div>
          <div />{/* spacer */}
          <div className="flex">
            <button
              onClick={() => router.push("/superadmin/categorias/criar")}
              className={btnPrimary}
            >
              Ir para criação
            </button>
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm grid grid-rows-[auto_1fr_auto] gap-3 min-h-[200px]">
          <div>
            <h2 className="text-lg font-medium">Listar categorias</h2>
            <p className="mt-1 text-sm text-gray-600">
              Visualize, edite ou exclua categorias.
            </p>
          </div>
          <div />{/* spacer */}
          <div className="flex">
            <button
              onClick={() => router.push("/superadmin/categorias")}
              className={btnPrimary}
            >
              Abrir lista
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
