// web/src/lib/preco.ts
export function formatBRLFromCents(cents?: number | null) {
  const v = Number.isFinite(cents) ? Number(cents) : 0;
  return (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function precoAtualCents(
  valorCheioCents?: number | null,
  emPromocao?: boolean | null,
  descontoPercent?: number | null,
) {
  const base = Number.isFinite(valorCheioCents) ? Number(valorCheioCents) : 0;
  if (!emPromocao || !Number.isFinite(descontoPercent) || !descontoPercent) return base;
  const pct = Math.max(1, Math.min(90, Math.round(Number(descontoPercent))));
  return Math.round(base * (100 - pct) / 100);
}

export function promocaoAtiva(
  emPromocao?: boolean | null,
  inicia?: Date | string | null,
  termina?: Date | string | null,
  agora = new Date(),
) {
  if (!emPromocao) return false;
  const start = inicia ? new Date(inicia) : null;
  const end = termina ? new Date(termina) : null;
  if (start && agora < start) return false;
  if (end && agora > end) return false;
  return true;
}
