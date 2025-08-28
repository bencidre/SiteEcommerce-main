// web/src/app/api/produtos/promocoes/route.ts
import { NextResponse } from "next/server";
import prisma from "../../../../../../lib/prisma"; // ajuste se seu prisma estiver em outro caminho
import { precoAtualCents } from "@/lib/preco";

export const runtime = "nodejs";

export async function GET() {
  const now = new Date();

  const produtos = await prisma.produto.findMany({
    where: {
      emPromocao: true,
      OR: [
        { promoIniciaEm: null, promoTerminaEm: null },
        { promoIniciaEm: { lte: now }, promoTerminaEm: null },
        { promoIniciaEm: null, promoTerminaEm: { gte: now } },
        { promoIniciaEm: { lte: now }, promoTerminaEm: { gte: now } },
      ],
      ativo: true,
      valor: { not: null },
    },
    select: {
      id: true,
      nome: true,
      imagem: true,
      valor: true,                 // centavos
      emPromocao: true,
      descontoPercent: true,
      promoIniciaEm: true,
      promoTerminaEm: true,
      categoria: { select: { id: true, nome: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 24,
  });

  const items = produtos.map((p) => ({
    ...p,
    valorAtualCents: precoAtualCents(p.valor, p.emPromocao, p.descontoPercent),
  }));

  return NextResponse.json({ produtos: items });
}
