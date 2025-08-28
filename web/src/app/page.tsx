// web/src/app/page.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import HeroSimple from "@/components/HeroCarousel";
import CategoryBar from "@/components/CategoryBar";
import ProductCardSmall from "@/components/ProductCardSmall";
import { listCategorias, listProdutos, listPromocoes } from "../lib/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [catRes, promoRes, prodRes] = await Promise.all([
    listCategorias().catch(() => [] as any),
    listPromocoes().catch(() => ({ produtos: [] as any[] })),
    listProdutos().catch(() => [] as any),
  ]);

  const categorias = (catRes as any).categorias ?? catRes ?? [];
  const promocoes: any[] = (promoRes as any).produtos ?? [];
  const produtos = (prodRes as any).produtos ?? prodRes ?? [];

  const slides = ["/banners/hero-1.png", "/banners/hero-2.png", "/banners/hero-3.png"];

  return (
    <main className="py-8">
      {/* HERO */}
      <div className="w-full flex justify-center mb-8">
        <div className="w-full max-w-6xl">
          <HeroSimple slides={slides} className="rounded-3xl" />
        </div>
      </div>

      {/* Categorias */}
      <section className="container mx-auto px-4 mb-8">
        <CategoryBar categorias={categorias} />
      </section>

      {/* ✅ Promoções */}
      {promocoes.length > 0 && (
        <section className="container mx-auto px-4 py-8 text-center">
          <div className="flex items-end justify-between max-w-6xl mx-auto">
            <div className="text-left">
              <h2 className="text-2xl font-semibold tracking-tight">Promoções</h2>
              <p className="mt-2 text-gray-500">Valor inicial e valor atual com desconto</p>
            </div>
            <a
              href="/promocoes"
              className="text-sm text-gray-700 hover:text-black underline underline-offset-4"
            >
              Ver todas as promoções
            </a>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-5">
            {promocoes.map((p: any) => (
              <div key={p.id ?? `${p.nome}-${p.preco}-${Math.random()}`} className="w-[200px] sm:w-[220px] md:w-[240px]">
                <ProductCardSmall p={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Novidades */}
      <section className="container mx-auto px-4 py-8 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">Novidades</h2>
        <p className="mt-2 text-gray-500">Produtos recém-chegados</p>

        <div className="mt-6 flex flex-wrap justify-center gap-5">
          {produtos.map((p: any) => (
            <div key={p.id ?? `${p.nome}-${Math.random()}`} className="w-[200px] sm:w-[220px] md:w-[240px]">
              <ProductCardSmall p={p} />
            </div>
          ))}
          {produtos.length === 0 && (
            <div className="text-center text-sm text-gray-500 col-span-full">
              Nenhum produto encontrado.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
