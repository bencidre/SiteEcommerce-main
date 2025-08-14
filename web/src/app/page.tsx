/* eslint-disable @typescript-eslint/no-explicit-any */
import HeroSimple from "../../src/components/HeroCarousel";
import CategoryBar from "@/components/CategoryBar";
import ProductCardSmall from "@/components/ProductCardSmall";
import { listCategorias, listProdutos } from "../lib/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  // tolerante ao formato { categorias: [...] } / { produtos: [...] } ou array direto
  const catRes = await listCategorias().catch(() => ([] as any));
  const categorias = (catRes as any).categorias ?? catRes ?? [];

  const prodRes = await listProdutos().catch(() => ([] as any));
  const produtos = (prodRes as any).produtos ?? prodRes ?? [];

  const slides = ["/banners/hero-1.png", "/banners/hero-2.png", "/banners/hero-3.png"];

  return (
    <main>
      {/* HERO (apenas imagens, sem efeito) */}
      <HeroSimple slides={slides} />

      {/* Categorias */}
      <section className="container mx-auto px-4">
        <CategoryBar categorias={categorias} />
      </section>

      {/* Novidades + Grid centralizado */}
      <section className="container mx-auto px-4 py-8">
        <h2 className="text-center text-2xl font-semibold tracking-tight">Novidades</h2>
        <p className="mt-2 text-center text-gray-500">Produtos recém-chegados</p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 justify-items-center">
          {produtos.map((p: any) => (
            <ProductCardSmall key={p.id} p={p} />
          ))}
          {produtos.length === 0 && (
            <div className="col-span-full text-center text-sm text-gray-500">
              Nenhum produto encontrado.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
