type Categoria = { id: number; nome: string | null; imagem: string | null };

export default function CategoryBar({ categorias }: { categorias: Categoria[] }) {
  if (!categorias?.length) return null;
  return (
    <section className="mx-auto mt-6 max-w-7xl px-4">
      <div className="no-scrollbar flex gap-4 overflow-x-auto py-2">
        {categorias.map((c) => {
          const src = c.imagem
            ? (c.imagem.startsWith("/") ? c.imagem : `/uploads/${c.imagem}`)
            : "/img/no-image.png";
          return (
            <div key={c.id} className="flex min-w-[140px] items-center gap-3 rounded-xl border bg-white px-3 py-2 shadow-sm">
              <img src={src} alt={c.nome ?? "Categoria"} className="h-10 w-10 rounded-full object-cover" />
              <span className="text-sm font-medium">{c.nome ?? "—"}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
