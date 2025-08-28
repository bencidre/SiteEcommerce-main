// src/lib/pricing.ts
export function effectivePriceCents(priceCents: number, onSale: boolean, salePercent?: number) {
  if (!onSale || !salePercent) return priceCents;
  return Math.round(priceCents * (100 - salePercent) / 100);
}

export function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
