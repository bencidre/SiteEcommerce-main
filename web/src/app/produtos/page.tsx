import { listProdutos } from "@/lib/api";
import ProductCardSmall from "@/components/ProductCardSmall";

export const dynamic = "force-dynamic";

export default async function ProdutosPage() {
  const produtos = await listProdutos();

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold">Produtos</h1>
      {!produtos.length ? (
        <p className="text-gray-500">Nenhum produto encontrado.</p>
      ) : (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {produtos.map((p) => (
            <ProductCardSmall key={p.id} p={p} />
          ))}
        </div>
      )}
    </main>
  );
}
