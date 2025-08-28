/* eslint-disable @typescript-eslint/no-explicit-any */
// web/src/app/api/produtos/[id]/promocao/route.ts
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/../../lib/prisma";

export const runtime = "nodejs";

function validarPayload(body: any) {
  const emPromocao = !!body?.emPromocao;
  const descontoPercent = body?.descontoPercent ?? null;
  const promoIniciaEm = body?.promoIniciaEm ?? null;
  const promoTerminaEm = body?.promoTerminaEm ?? null;

  if (emPromocao) {
    const pct = Number(descontoPercent);
    if (!Number.isInteger(pct) || pct < 1 || pct > 90) {
      return { ok: false, error: "descontoPercent deve ser inteiro entre 1 e 90" };
    }
  }
  return { ok: true, emPromocao, descontoPercent: descontoPercent ? Number(descontoPercent) : null, promoIniciaEm, promoTerminaEm };
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "id inválido" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const v = validarPayload(body);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const data: any = {
    emPromocao: v.emPromocao,
    descontoPercent: v.emPromocao ? v.descontoPercent : null,
    promoIniciaEm: v.emPromocao && v.promoIniciaEm ? new Date(v.promoIniciaEm) : null,
    promoTerminaEm: v.emPromocao && v.promoTerminaEm ? new Date(v.promoTerminaEm) : null,
  };

  const updated = await prisma.produto.update({
    where: { id },
    data,
    select: {
      id: true,
      nome: true,
      valor: true,
      emPromocao: true,
      descontoPercent: true,
      promoIniciaEm: true,
      promoTerminaEm: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ produto: updated });
}
