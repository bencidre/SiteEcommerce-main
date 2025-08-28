// web/src/app/produtos/[id]/page.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-html-link-for-pages */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduto } from "@/lib/api";
import { fixUrl } from "@/lib/fixUrl";
import AddToCartButton from "@/components/AddToCartButton";
import type { Produto as CartProduto } from "@/context/cart";

export const dynamic = "force-dynamic";

/* ===== Helpers de preço/promoção ===== */
function formatBRL(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format((cents || 0) / 100);
}

// Garante centavos (int). Se vier float (reais), *100.
function normalizeValorToCents(v: any): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Number.isInteger(n) ? n : Math.round(n * 100);
}
function clampPercent(n: any) {
  const x = Math.round(Number(n) || 0);
  return Math.max(1, Math.min(90, x));
}
function isPromoActive(p: any) {
  if (!p?.emPromocao) return false;
  const now = Date.now();
  const start = p?.promoIniciaEm ? new Date(p.promoIniciaEm).getTime() : null;
  const end   = p?.promoTerminaEm ? new Date(p.promoTerminaEm).getTime() : null;
  if (start && now < start) return false;
  if (end && now > end) return false;
  return true;
}
function computePrices(p: any) {
  const originalCents = normalizeValorToCents(p?.valor);
  const active = isPromoActive(p);
  const pct = clampPercent(p?.descontoPercent);

  if (active && pct) {
    const currentCents = Math.round(originalCents * (100 - pct) / 100);
    return { originalCents, currentCents, hasPromo: true, pct };
  }
  return { originalCents, currentCents: originalCents, hasPromo: false, pct: 0 };
}

export default async function ProdutoDetalhe({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;

  const produto = await getProduto(id).catch(() => null);
  if (!produto) return notFound();

  const { originalCents, currentCents, hasPromo, pct } = computePrices(produto);

  // Produto a ser enviado ao carrinho: usar preço ATUAL (com desconto) em centavos
  const produtoParaCarrinho: CartProduto = {
    id: (produto as any).id,
    nome: produto.nome ?? "",
    imagem: produto.imagem ?? undefined,
    valor: currentCents, // 💡 já com o desconto e em CENTAVOS
    categoria: produto.categoria
      ? {
          id: (produto.categoria as any).id,
          nome: produto.categoria.nome ?? undefined,
        }
      : undefined,
  };

  const categoriaNome = produto?.categoria?.nome ?? "Categoria";
  const categoriaId = produto?.categoria?.id;

  return (
    <main className="container mx-auto px-4 py-8">
      <Link href="/produtos" className="text-sm text-gray-500 hover:underline" prefetch={false}>
        &larr; Voltar
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-2 items-start">
        {/* Imagem */}
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <div className="w-full max-w-sm sm:max-w-md mx-auto lg:mx-0">
            <img
              src={fixUrl(produto?.imagem)}
              alt={produto?.nome ?? "Imagem do produto"}
              className="block w-full max-h-[480px] object-contain rounded-md"
              loading="lazy"
            />
          </div>
        </div>

        {/* Infos */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {produto?.nome ?? "Produto"}
          </h1>

          <div className="mt-1">
            {categoriaId ? (
              <Link
                href={`/categorias/${categoriaId}`}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 transition"
                prefetch={false}
              >
                {categoriaNome}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-600 ring-1 ring-gray-200">
                {categoriaNome}
              </span>
            )}
          </div>

          {/* Preço com promoção */}
          <div className="mt-6">
            {hasPromo ? (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold text-emerald-600">
                  {formatBRL(currentCents)}
                </span>
                <span className="text-sm line-through text-gray-500">
                  {formatBRL(originalCents)}
                </span>
                <span className="text-xs rounded-md bg-green-100 text-green-800 px-2 py-0.5">
                  -{pct}%
                </span>
              </div>
            ) : (
              <p className="text-2xl font-bold text-emerald-600">
                {formatBRL(originalCents)}
              </p>
            )}
          </div>

          <p className="mt-4 leading-relaxed text-gray-700">
            {produto?.descricao || "Sem descrição."}
          </p>

          <div className="mt-8">
            <AddToCartButton produto={produtoParaCarrinho} qtd={1} />
          </div>
        </div>
      </div>
    </main>
  );
}
