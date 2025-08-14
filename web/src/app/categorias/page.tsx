import Link from "next/link";
import { listCategorias } from "@/lib/api";
import { fixUrl } from "@/lib/fixUrl";

export const dynamic = "force-dynamic";

export default async function CategoriasPage() {
  const categorias = await listCategorias();

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold">Categorias</h1>

      {!categorias.length ? (
        <p className="mt-6 text-gray-500">Nenhuma categoria encontrada.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {categorias.map((c) => (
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
