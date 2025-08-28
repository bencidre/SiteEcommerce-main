/* eslint-disable @typescript-eslint/no-explicit-any */
import ProductCardSmall from "@/components/ProductCardSmall";
import { listPromocoes } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function PromocoesPage() {
  const { produtos } = await listPromocoes(24).catch(() => ({ produtos: [] as any[] }));

  return (
    <main className="container mx-auto px-4 py-10 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Promoções</h1>
      <p className="mt-2 text-gray-500">Produtos com desconto (valor original e atual)</p>

      <div className="mt-6 flex flex-wrap justify-center gap-5">
        {produtos.map((p: any) => (
          <div key={p.id} className="w-[200px] sm:w-[220px] md:w-[240px]">
            <ProductCardSmall p={p} />
          </div>
        ))}

        {produtos.length === 0 && (
          <div className="text-center text-sm text-gray-500 col-span-full">
            Nenhuma promoção ativa no momento.
          </div>
        )}
      </div>
    </main>
  );
}
