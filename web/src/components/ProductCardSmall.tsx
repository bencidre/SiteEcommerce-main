/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import AddToCartButton from "@/components/AddToCartButton";
import { fixUrl } from "@/lib/fixUrl";
import type { Produto as ApiProduto } from "@/lib/api";
import type { Produto as CartProduto } from "@/context/cart";

/** Campos de promoção que faltam no tipo da API */
type PromoFields = {
  emPromocao?: boolean | null;
  descontoPercent?: number | null;
  promoIniciaEm?: string | Date | null;
  promoTerminaEm?: string | Date | null;
};

type ProdutoComPromo = ApiProduto & PromoFields;

/* Helpers */
function centsFromUnknown(x: unknown): number {
  const n = Number(x ?? 0);
  if (!Number.isFinite(n)) return 0;
  // heurística: se inteiro e >= 1000, tratamos como centavos; senão, reais
  return Number.isInteger(n) && Math.abs(n) >= 1000 ? n : Math.round(n * 100);
}
function formatBRLFromCents(cents?: number | null) {
  const v = Number.isFinite(cents) ? Number(cents) : 0;
  return (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function precoAtualCents(
  baseCents: number,
  emPromocao?: boolean | null,
  descontoPercent?: number | null
) {
  if (!emPromocao || !Number.isFinite(descontoPercent) || !descontoPercent) return baseCents;
  const pct = Math.max(1, Math.min(90, Math.round(Number(descontoPercent))));
  return Math.round((baseCents * (100 - pct)) / 100);
}
function promocaoAtiva(
  emPromocao?: boolean | null,
  inicia?: Date | string | null,
  termina?: Date | string | null,
  agora = new Date()
) {
  if (!emPromocao) return false;
  const start = inicia ? new Date(inicia) : null;
  const end = termina ? new Date(termina) : null;
  if (start && agora < start) return false;
  if (end && agora > end) return false;
  return true;
}

/** Ícone de coração (preenchido/vazio) */
function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-5 w-5 ${filled ? "fill-red-600" : "fill-none"} stroke-red-600`}
      strokeWidth={1.8}
      aria-hidden
    >
      <path
        d="M16.5 3.5c-1.7 0-3.2.9-4.5 2.4C10.7 4.4 9.2 3.5 7.5 3.5A5.5 5.5 0 0 0 2 9c0 6.6 9 11 10 11s10-4.4 10-11a5.5 5.5 0 0 0-5.5-5.5z"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function ProductCardSmall({ p }: { p: ProdutoComPromo }) {
  const router = useRouter();
  const pathname = usePathname();

  // imagem com fallback
  const img = p.imagem ? fixUrl(p.imagem) : "/images/placeholder-product.png";

  // preço base (aceita reais ou centavos)
  const baseCents = centsFromUnknown(p.valor);

  // promoção
  const ativa = promocaoAtiva(p.emPromocao, p.promoIniciaEm as any, p.promoTerminaEm as any);
  const currentCents = precoAtualCents(baseCents, ativa, p.descontoPercent ?? null);
  const currentReais = currentCents / 100;

  // carrinho (usa preço atual em REAIS)
  const produtoParaCarrinho: CartProduto = {
    id: p.id as CartProduto["id"],
    nome: p.nome ?? "",
    imagem: p.imagem ?? undefined,
    valor: currentReais,
    categoria: p.categoria
      ? {
          id: p.categoria.id as NonNullable<CartProduto["categoria"]>["id"],
          nome: p.categoria.nome ?? undefined,
        }
      : undefined,
  };

  const href = `/produtos/${encodeURIComponent(String(p.id))}`;

  // ===== Favorito =====
  const [fav, setFav] = useState<boolean>(false);
  const [loadingFav, setLoadingFav] = useState<boolean>(false);

  // Carrega status do favorito
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/favoritos/check/${p.id}`, {
          cache: "no-store",
          credentials: "include",
        });
        if (!alive) return;
        if (res.status === 401) {
          setFav(false);
          return;
        }
        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          setFav(!!json.favorite);
        }
      } catch {
        // silencioso
      }
    })();
    return () => {
      alive = false;
    };
  }, [p.id]);

  const toggleFav = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (loadingFav) return;

      setLoadingFav(true);
      try {
        const method = fav ? "DELETE" : "POST";
        const res = await fetch(`/api/favoritos/${p.id}`, {
          method,
          credentials: "include",
          headers: { "content-type": "application/json" },
        });

        if (res.status === 401) {
          // redireciona ao login mantendo retorno
          router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
          return;
        }

        if (!res.ok) {
          // opcional: toast de erro
          return;
        }
        setFav((v) => !v);
      } finally {
        setLoadingFav(false);
      }
    },
    [fav, loadingFav, p.id, pathname, router]
  );

  return (
    <div className="group rounded-lg border bg-white p-3 shadow-sm hover:shadow-md transition w-full">
      <Link href={href} className="block">
        <div className="relative aspect-square w-full overflow-hidden rounded">
          <Image
            src={img}
            alt={p.nome ?? "Produto"}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
            className="object-cover"
            priority={false}
          />

          {/* Botão Favoritar (overlay no canto superior direito) */}
          <button
            type="button"
            onClick={toggleFav}
            aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            className="absolute right-2 top-2 rounded-full bg-white/90 backdrop-blur px-2.5 py-2 shadow ring-1 ring-black/5 hover:bg-white focus:outline-none"
          >
            <HeartIcon filled={fav} />
          </button>
        </div>

        <h3 className="mt-2 line-clamp-2 text-sm font-medium">{p.nome ?? "Produto"}</h3>

        {/* Preço */}
        <div className="mt-1">
          {ativa && Number.isFinite(p.descontoPercent) ? (
            <div>
              <div className="text-xs line-through opacity-60">
                {formatBRLFromCents(baseCents)}
              </div>
              <div className="flex items-baseline gap-2">
                <div className="text-sm font-semibold text-emerald-600">
                  {formatBRLFromCents(currentCents)}
                </div>
                <span className="text-[10px] px-2 py-0.5 bg-red-100 text-red-700 rounded-full">
                  -{Math.round(Number(p.descontoPercent))}%
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm font-semibold text-emerald-600">
              {formatBRLFromCents(baseCents)}
            </p>
          )}
        </div>
      </Link>

      <div className="mt-2">
        <AddToCartButton produto={produtoParaCarrinho} />
      </div>
    </div>
  );
}
