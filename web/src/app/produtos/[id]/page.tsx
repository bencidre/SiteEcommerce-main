/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-html-link-for-pages */
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduto } from "@/lib/api";
import { fixUrl } from "@/lib/fixUrl";
import AddToCartButton from "@/components/AddToCartButton";
import type { Produto as CartProduto } from "@/context/cart"; // 👈 importe o tipo do carrinho

export const dynamic = "force-dynamic";

export default async function ProdutoDetalhe({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const produto = await getProduto(id).catch(() => null);
  if (!produto) return notFound();

  // 🔧 Converte API → tipo esperado pelo carrinho
  const produtoParaCarrinho: CartProduto = {
    id: (produto as any).id,                         // se no carrinho for string|number, "as any" resolve
    nome: produto.nome ?? "",
    imagem: produto.imagem ?? undefined,
    valor: Number(produto.valor ?? 0),               // garante que NÃO seja undefined
    categoria: produto.categoria
      ? {
          id: (produto.categoria as any).id,
          nome: produto.categoria.nome ?? undefined,
        }
      : undefined,                                   // null → undefined (o tipo do carrinho não aceita null)
    // ⚠️ NÃO inclua chaves que não existem no tipo do carrinho (ex.: descricao)
  };

  const categoriaNome = produto?.categoria?.nome ?? "Categoria";
  const categoriaId = produto?.categoria?.id;

  const precoBRL = Number(produto?.valor ?? 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    <main className="container mx-auto px-4 py-8">
      <Link href="/produtos" className="text-sm text-gray-500 hover:underline" prefetch={false}>
        &larr; Voltar
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-2 items-start">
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

          <p className="mt-6 text-2xl font-bold text-emerald-600">{precoBRL}</p>

          <p className="mt-4 leading-relaxed text-gray-700">
            {produto?.descricao || "Sem descrição."}
          </p>

          <div className="mt-8">
            {/* ✅ agora passa o shape do carrinho */}
            <AddToCartButton produto={produtoParaCarrinho} qtd={1} />
          </div>
        </div>
      </div>
    </main>
  );
}
