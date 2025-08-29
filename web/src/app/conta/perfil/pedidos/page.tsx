/* eslint-disable @typescript-eslint/no-explicit-any */
import { headers } from "next/headers";
import RecomprarButton from "@/components/RecomprarButton";
import Link from "next/link";

export const dynamic = "force-dynamic";

/** Monta a base para SSR (respeita proxy/host) */
function baseUrlFrom(h: Headers) {
  const proto =
    h.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "production" ? "https" : "http");
  const host =
    h.get("x-forwarded-host") ??
    h.get("host") ??
    (process.env.FRONT_ORIGIN?.replace(/^https?:\/\//, "") || "localhost:3001");
  return `${proto}://${host}`;
}

/** Busca JSON encaminhando cookie do usuário */
async function fetchJSON(path: string) {
  const h = await headers();
  const base = baseUrlFrom(h);
  const cookie = h.get("cookie") || "";
  const res = await fetch(`${base}${path}`, {
    cache: "no-store",
    headers: { cookie },
    redirect: "manual",
  });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

/** Normaliza várias formas de histórico de pedidos */
function normalizePedidos(data: any): any[] {
  const arr: any[] = Array.isArray(data?.pedidos)
    ? data.pedidos
    : Array.isArray(data?.orders)
    ? data.orders
    : Array.isArray(data)
    ? data
    : [];

  return arr.map((o) => {
    const id =
      o.id ??
      o.pedidoId ??
      o.numero_pedido ??
      o.orderId ??
      o.codigo ??
      o.uuid ??
      null;

    // total em centavos (tenta vários campos)
    const totalCents =
      o.totalCents ??
      o.total_centavos ??
      o.total ??
      o.valor_total ??
      o.valorCents ??
      null;

    // itens: tentamos alguns caminhos
    const itemsRaw =
      Array.isArray(o.itens) ? o.itens :
      Array.isArray(o.items) ? o.items :
      Array.isArray(o.produtos) ? o.produtos :
      [];

    const items = itemsRaw.map((it: any) => {
      const p = it.produto || it.product || it.addfavo || it;
      const qtd = it.qtd ?? it.quantidade ?? it.qty ?? 1;
      const val =
        it.valor ??
        it.priceCents ??
        it.unitPriceCents ??
        p?.valor ??
        p?.priceCents ??
        null;

      return {
        id: p?.id ?? it.id,
        nome: p?.nome ?? p?.name ?? it.nome ?? "Produto",
        imagem: p?.imagem ?? p?.image ?? it.imagem ?? null,
        qtd,
        valor: val, // centavos - unitário
      };
    });

    const created =
      o.createdAt ??
      o.data ??
      o.data_criacao ??
      o.created_at ??
      null;

    const status =
      o.status ??
      o.situacao ??
      o.state ??
      null;

    return {
      id,
      totalCents,
      items,
      createdAt: created ? new Date(created) : null,
      status,
    };
  });
}

function formatBRLFromCents(v?: number | null) {
  const n = typeof v === "number" ? v : Number(v ?? 0);
  if (!Number.isFinite(n)) return "R$ 0,00";
  return (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function PedidosPage() {
  // Ajuste o endpoint para o seu histórico real:
  // exemplos possíveis: /api/pedidos/historico, /api/pedidos, /api/site/pedidos
  const json =
    (await fetchJSON("/api/pedidos/historico")) ??
    (await fetchJSON("/api/pedidos")) ??
    [];

  const pedidos = normalizePedidos(json);

  return (
    <section className="grid gap-4 max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-semibold">Minhas Compras</h2>

      {pedidos.length === 0 ? (
        <p className="text-sm text-gray-600">
          Você ainda não realizou compras.
          <Link href="/produtos" className="text-emerald-700 hover:underline ml-1" prefetch={false}>
            Ver produtos
          </Link>
        </p>
      ) : (
        <div className="grid gap-4">
          {pedidos.map((p) => (
            <div key={p.id} className="rounded-lg border p-4 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-gray-600">
                  <span className="font-medium text-gray-900">
                    Pedido #{p.id}
                  </span>
                  {p.createdAt && (
                    <span className="ml-2">
                      · {p.createdAt.toLocaleDateString("pt-BR")} {p.createdAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                  {p.status && <span className="ml-2">· {p.status}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatBRLFromCents(p.totalCents)}</span>
                  {/* Botão client que adiciona os itens no carrinho */}
                  <RecomprarButton pedidoId={Number(p.id)} />
                </div>
              </div>

              {p.items?.length > 0 && (
                <ul className="mt-3 grid gap-2 text-sm">
                  {p.items.map((it: any) => (
                    <li key={`${p.id}-${it.id}`} className="flex items-center justify-between">
                      <span className="truncate">
                        {it.nome} <span className="text-gray-500">x{it.qtd}</span>
                      </span>
                      <span className="text-gray-600">{formatBRLFromCents(it.valor)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
