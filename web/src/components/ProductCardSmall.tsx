/* eslint-disable @typescript-eslint/no-explicit-any */
// web/src/components/ProductCardSmall.tsx
import Link from "next/link";
import Image from "next/image";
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
function precoAtualCents(baseCents: number, emPromocao?: boolean | null, descontoPercent?: number | null) {
  if (!emPromocao || !Number.isFinite(descontoPercent) || !descontoPercent) return baseCents;
  const pct = Math.max(1, Math.min(90, Math.round(Number(descontoPercent))));
  return Math.round(baseCents * (100 - pct) / 100);
}
function promocaoAtiva(emPromocao?: boolean | null, inicia?: Date | string | null, termina?: Date | string | null, agora = new Date()) {
  if (!emPromocao) return false;
  const start = inicia ? new Date(inicia) : null;
  const end = termina ? new Date(termina) : null;
  if (start && agora < start) return false;
  if (end && agora > end) return false;
  return true;
}

export default function ProductCardSmall({ p }: { p: ProdutoComPromo }) {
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
          />
        </div>

        <h3 className="mt-2 line-clamp-2 text-sm font-medium">{p.nome ?? "Produto"}</h3>

        {/* Preço */}
        <div className="mt-1">
          {ativa && Number.isFinite(p.descontoPercent) ? (
            <div>
              <div className="text-xs line-through opacity-60">{formatBRLFromCents(baseCents)}</div>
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
