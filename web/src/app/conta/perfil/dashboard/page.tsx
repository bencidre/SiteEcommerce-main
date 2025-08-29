/* eslint-disable @typescript-eslint/no-explicit-any */
export const dynamic = "force-dynamic";
export default function DashboardPage() {
  return (
    <section className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-semibold">Dashboard do Usuário</h1>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Pedidos</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Itens comprados</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Favoritos</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
        <div className="rounded-xl border p-4">
          <div className="text-sm text-gray-500">Última compra</div>
          <div className="mt-1 text-2xl font-bold">—</div>
        </div>
      </div>

      <div className="rounded-xl border p-4">
        <h3 className="font-medium">Atividade recente</h3>
        <p className="text-sm text-gray-600 mt-1">Sem registros ainda.</p>
      </div>
    </section>
  );
}
