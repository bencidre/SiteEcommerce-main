/* eslint-disable @typescript-eslint/no-explicit-any */
// web/src/app/api/products/on-sale/route.ts
import { NextResponse } from "next/server";
import prisma from "@/../../lib/prisma"; // 🔁 ajuste se seu prisma estiver em outro caminho
export const runtime = "nodejs";

function effectivePriceCents(priceCents: number, onSale: boolean, salePercent?: number | null) {
  if (!onSale || !salePercent) return priceCents;
  return Math.round(priceCents * (100 - salePercent) / 100);
}

export async function GET() {
  const now = new Date();
  const items = await prisma.product.findMany({
    where: {
      onSale: true,
      OR: [
        { saleStartsAt: null, saleEndsAt: null },
        { saleStartsAt: { lte: now }, saleEndsAt: null },
        { saleStartsAt: null, saleEndsAt: { gte: now } },
        { saleStartsAt: { lte: now }, saleEndsAt: { gte: now } },
      ],
    },
    orderBy: { updatedAt: "desc" },
    take: 24,
  });

  const products = items.map((p: { id: any; name: any; slug: any; priceCents: number; onSale: boolean; salePercent: number | null | undefined; }) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    priceCents: p.priceCents,
    onSale: p.onSale,
    salePercent: p.salePercent,
    currentPriceCents: effectivePriceCents(p.priceCents, p.onSale, p.salePercent),
  }));

  return NextResponse.json({ products });
}
