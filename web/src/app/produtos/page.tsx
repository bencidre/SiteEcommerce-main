/* eslint-disable @next/next/no-html-link-for-pages */
import { getProduto } from "../../../lib/api";
import { notFound } from "next/navigation";

export default async function ProdutoDetalhe({ params }: { params: { id: string } }) {
  const { produto } = await getProduto(params.id).catch(() => ({ produto: null }));
  if (!produto) return notFound();

  const src = produto.imagem
    ? (produto.imagem.startsWith("/") ? produto.imagem : `/uploads/${produto.imagem}`)
    : "/img/no-image.png";

  return (
    <main className="mx-auto my-8 max-w-5xl">
      <a href="/" className="text-sm text-gray-500 hover:underline">← Voltar</a>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-4">
          <div className="aspect-square overflow-hidden rounded-lg bg-gray-100">
            <img src={src} alt={produto.nome ?? "Produto"} className="h-full w-full object-contain" />
          </div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <h1 className="text-2xl font-semibold">{produto.nome ?? "Produto"}</h1>
          <p className="mt-2 text-sm text-gray-500">{produto.categoria?.nome ?? "Categoria"}</p>
          <div className="mt-4 text-2xl font-bold text-emerald-700">
            R$ {(produto.valor ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </div>
          <p className="mt-4 text-gray-700">{produto.descricao ?? "Sem descrição."}</p>
        </div>
      </div>
    </main>
  );
}
