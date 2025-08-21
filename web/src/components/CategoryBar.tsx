import Link from "next/link";
import { fixUrl } from "@/lib/fixUrl";
import { Categoria } from "@/types";

export default function CategoryBar({ categorias = [] as Categoria[] }) {
  if (!categorias.length) return null;

  return (
    <section className="w-full bg-white border-y">
      <div className="container mx-auto px-4 py-3">
        <ul className="flex gap-4 overflow-x-auto">
          {categorias.map((c) => (
            <li key={c.id}>
              <Link
                href={`/categorias/${c.id}`}
                className="group flex items-center gap-2 rounded-full border px-3 py-1 hover:bg-gray-50 cursor-pointer"
              >
                {c.imagem && (
                  <img
                    src={fixUrl(c.imagem)}
                    alt={c.nome}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                )}
                <span className="text-sm font-medium group-hover:text-gray-900">
                  {c.nome}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
