import { NextResponse } from "next/server";
import prisma from "@/../../lib/prisma"; // default import

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const id = Number(params.id);

  console.log("params.id:", params.id);
console.log("id convertido:", id);


  if (isNaN(id)) {
    return NextResponse.json({ erro: "ID inválido" }, { status: 400 });
  }

  const produto = await prisma.produto.findUnique({
    where: { id },
    select: {
      id: true,
      nome: true,
      valor: true,
      imagem: true,
      ativo: true,
      estoque: true,
    },
  });

  if (!produto) {
    return NextResponse.json({ erro: "Produto não encontrado" }, { status: 404 });
  }

  return NextResponse.json(produto);
}
