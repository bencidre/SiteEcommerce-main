import Link from "next/link";

type Props = { categorias: Array<{ id: number | string; nome: string; imagem?: string | null }> };

export default function CategoryGrid({ categorias }: Props) {
  if (!categorias?.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <h2 className="mb-6 text-2xl font-bold tracking-tight">Categorias</h2>
      <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {categorias.map((c) => (
          <Link
            key={c.id}
            href={`/categorias/${c.id}`}
            className="group rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition"
          >
            <div className="aspect-[1.6] w-full overflow-hidden rounded-lg bg-gray-100">
              {c.imagem ? (
                // usa <img> simples, pois as imagens vêm do backend
                <img
                  src={c.imagem.startsWith("/") ? c.imagem : `/uploads/${c.imagem}`}
                  alt={c.nome}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full grid place-content-center text-gray-400 text-sm">Sem imagem</div>
              )}
            </div>
            <p className="mt-3 line-clamp-1 font-medium group-hover:text-blue-600">{c.nome}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
