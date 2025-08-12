/* eslint-disable @typescript-eslint/no-explicit-any */
import { listCategorias, listProdutos } from "../../lib/api";
import CategoryBar from "@/components/CategoryBar";
import ProductCardSmall from "@/components/ProductCardSmall";
import HeroCarousel from "@/components/HeroCarousel";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Fallback pra não quebrar se o back cair
  const [catRes, prodRes] = await Promise.allSettled([listCategorias(), listProdutos()]);

  const categorias =
    catRes.status === "fulfilled" && Array.isArray(catRes.value?.categorias)
      ? catRes.value.categorias
      : [];

  const produtos =
    prodRes.status === "fulfilled" && Array.isArray(prodRes.value?.produtos)
      ? prodRes.value.produtos
      : [];

  const slides = ["/banners/hero-1.png", "/banners/hero-2.png", "/banners/hero-3.png"]; // coloque em /public/banners

  return (
    <main className="min-h-screen bg-gray-50">
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4">
        <HeroCarousel slides={slides} className="mb-6" />
      </section>

      {/* Categorias */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <CategoryBar categorias={categorias} />
      </section>

      {/* Novidades */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-gray-900">Novidades</h2>
        <div className="mt-6 grid justify-items-center gap-6 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))] max-w-6xl mx-auto">
          {produtos.map((p: any) => (
            <ProductCardSmall key={p.id} p={p} />
          ))}
          {produtos.length === 0 && (
            <p className="text-sm text-gray-500">Sem produtos no momento.</p>
          )}
        </div>
      </section>
    </main>
  );
}
