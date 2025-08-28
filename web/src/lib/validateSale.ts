// src/lib/validateSale.ts
export function assertValidSale(onSale: boolean, salePercent?: number) {
  if (!onSale) return;
  if (salePercent == null) throw new Error("salePercent é obrigatório quando onSale=true");
  if (!Number.isInteger(salePercent) || salePercent < 1 || salePercent > 90) {
    throw new Error("salePercent deve ser inteiro entre 1 e 90");
  }
}
