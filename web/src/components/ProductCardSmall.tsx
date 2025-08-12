import Link from "next/link";
import Image from "next/image";

type Produto = {
  id: number | string;
  nome?: string | null;
  valor?: number | null;
  imagem?: string | null; // pode vir só o filename ou "/uploads/..."
  categoria?: { nome?: string | null } | null;
};

export default function ProductCardSmall({ p }: { p: Produto }) {
  // Normaliza caminho da imagem
  let img = p.imagem || "";
  if (img && !img.startsWith("/uploads/") && !img.startsWith("/")) {
    img = `/uploads/${img}`;
  }
  if (!img) {
    img = "/img/no-image.png"; // coloque esse placeholder em /public/img/no-image.png
  }

  return (
    <article className="w-[170px] sm:w-[180px]">
      <Link href={`/produtos/${p.id}`} className="group block">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-gray-100">
          <Image
            src={img}
            alt={p.nome || "Produto"}
            fill
            sizes="180px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <h3 className="mt-2 line-clamp-2 text-sm font-medium text-gray-900">{p.nome}</h3>
        <p className="text-xs text-gray-500">{p.categoria?.nome || "—"}</p>
        <p className="mt-1 text-sm font-semibold text-gray-900">
          R$ {(Number(p.valor || 0)).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
        </p>
      </Link>
    </article>
  );
}
