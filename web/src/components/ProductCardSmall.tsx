// src/components/ProductCardSmall.tsx
import Link from "next/link";
import Image from "next/image";
import AddToCartButton from "@/components/AddToCartButton";
import { fixUrl } from "@/lib/fixUrl";
import type { Produto } from "@/lib/api";

export default function ProductCardSmall({ p }: { p: Produto }) {
  const img = fixUrl(p.imagem);

  return (
    <div className="group rounded-lg border bg-white p-3 shadow-sm hover:shadow-md transition w-full">
      <Link href={`/produtos/${p.id}`} className="block">
        <div className="relative aspect-square w-full overflow-hidden rounded">
          <Image
            src={img}
            alt={p.nome}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
            className="object-cover"
          />
        </div>
        <h3 className="mt-2 line-clamp-2 text-sm font-medium">{p.nome}</h3>
        <p className="mt-1 text-sm font-semibold text-emerald-600">
          {Number(p.valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}
        </p>
      </Link>

      <div className="mt-2">
        <AddToCartButton produto={p} />
      </div>
    </div>
  );
}
