/* eslint-disable @typescript-eslint/no-explicit-any */
import RecomprarButton from "@/components/RecomprarButton";

export const dynamic = "force-dynamic";

async function getPedidos() {
  const res = await fetch("/api/me/pedidos", { cache: "no-store", credentials: "include" as any });
  if (!res.ok) return { pedidos: [] as any[] };
  return res.json();
}
function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((cents || 0) / 100);
}

export default async function MinhasCompras() {
  const { pedidos } = await getPedidos();

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold">Minhas compras</h1>

      <div className="mt-6 grid gap-4">
        {pedidos?.map((pd: any) => {
          const total = (pd?.itens || []).reduce((acc: number, it: any) => {
            const unit = Number.isInteger(it?.produto?.valor) ? it.produto.valor : Math.round((Number(it?.produto?.valor)||0)*100);
            return acc + unit * (it?.quantidade || 1);
          }, 0);
          return (
            <div key={pd.id} className="rounded-xl border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Pedido #{pd.id}</div>
                  <div className="text-sm text-gray-500">{new Date(pd.createdAt).toLocaleString("pt-BR")}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-500">Total</div>
                  <div className="font-semibold">{formatBRL(total)}</div>
                </div>
              </div>

              <div className="mt-3 text-sm text-gray-600">
                {(pd?.itens || []).slice(0, 3).map((it: any) => it?.produto?.nome).filter(Boolean).join(", ")}
                {(pd?.itens || []).length > 3 ? "..." : ""}
              </div>

              <div className="mt-4">
                <RecomprarButton pedidoId={pd.id} />
              </div>
            </div>
          );
        })}

        {(!pedidos || pedidos.length === 0) && (
          <p className="text-sm text-gray-500">Você ainda não tem compras.</p>
        )}
      </div>
    </main>
  );
}
