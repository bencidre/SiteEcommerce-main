/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { fixUrl } from "@/lib/fixUrl";

export const dynamic = "force-dynamic";

async function fetchCategorias() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categorias`, {
    cache: "no-store", // força atualização
  });
  if (!res.ok) throw new Error("Erro ao buscar categorias");
  return res.json();
}

export default async function CategoriasPage() {
  const categorias = await fetchCategorias();

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold">Categorias</h1>

      {!categorias.length ? (
        <p className="mt-6 text-gray-500">Nenhuma categoria encontrada.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {categorias.map((c: any) => (
            <Link
              key={c.id}
              href={`/categorias/${c.id}`}
              className="group rounded-lg border bg-white p-4 hover:shadow-sm transition"
            >
              <div className="aspect-[3/2] w-full overflow-hidden rounded bg-gray-100">
                <img
                  src={fixUrl(c.imagem)}
                  alt={c.nome}
                  className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]"
                />
              </div>
              <p className="mt-3 text-center font-medium">{c.nome}</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
