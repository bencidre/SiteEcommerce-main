/* eslint-disable @next/next/no-html-link-for-pages */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound } from "next/navigation";
import ProductCardSmall from "@/components/ProductCardSmall";

export const dynamic = "force-dynamic";

async function fetchCategoria(id: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categorias/${id}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

export default async function CategoriaDetalhe({ params }: { params: { id: string } }) {
  const categoria = await fetchCategoria(params.id);
  if (!categoria) return notFound();

  const produtos: any[] = Array.isArray(categoria.produtos) ? categoria.produtos : [];

  return (
    <main className="container mx-auto px-4 py-8">
      <a href="/categorias" className="text-sm text-gray-500 hover:underline">
        &larr; Todas as categorias
      </a>

      <h1 className="mt-3 text-2xl font-semibold">{categoria.nome}</h1>

      {!produtos.length ? (
        <p className="mt-6 text-gray-500">Nenhum produto nesta categoria.</p>
      ) : (
        <div className="mt-6 grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {produtos.map((p: any) => (
            <ProductCardSmall key={p.id} p={p} />
          ))}
        </div>
      )}
    </main>
  );
}
