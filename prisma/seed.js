// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // Categoria base
  const categoria = await prisma.categoria.upsert({
    where: { id: 100 },                 // ID fixo para idempotência
    update: { nome: "Camisetas" },
    create: { id: 100, nome: "Camisetas", imagem: "/images/categorias/camisetas.png" },
  });

  // Produto 1: promoção sempre ativa
  await prisma.produto.upsert({
    where: { id: 1001 },
    update: {
      nome: "Camiseta Premium",
      imagem: "/images/sample/camiseta.jpg",
      valor: 12990,           // centavos (R$ 129,90)
      ativo: true,
      categoria_id: categoria.id,
      emPromocao: true,
      descontoPercent: 20,
      promoIniciaEm: null,
      promoTerminaEm: null,
    },
    create: {
      id: 1001,
      nome: "Camiseta Premium",
      imagem: "/images/sample/camiseta.jpg",
      valor: 12990,
      ativo: true,
      categoria_id: categoria.id,
      emPromocao: true,
      descontoPercent: 20,
      promoIniciaEm: null,
      promoTerminaEm: null,
    },
  });

  // Produto 2: sem promoção
  await prisma.produto.upsert({
    where: { id: 1002 },
    update: {
      nome: "Camiseta Básica",
      imagem: "/images/sample/camiseta-basica.jpg",
      valor: 7990,            // R$ 79,90
      ativo: true,
      categoria_id: categoria.id,
      emPromocao: false,
      descontoPercent: null,
      promoIniciaEm: null,
      promoTerminaEm: null,
    },
    create: {
      id: 1002,
      nome: "Camiseta Básica",
      imagem: "/images/sample/camiseta-basica.jpg",
      valor: 7990,
      ativo: true,
      categoria_id: categoria.id,
      emPromocao: false,
      descontoPercent: null,
      promoIniciaEm: null,
      promoTerminaEm: null,
    },
  });

  // Produto 3: promoção com janela (ontem → +7 dias)
  const now = new Date();
  const starts = new Date(now.getTime() - 24 * 60 * 60 * 1000); // ontem
  const ends = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // +7 dias

  await prisma.produto.upsert({
    where: { id: 1003 },
    update: {
      nome: "Calça Jeans Slim",
      imagem: "/images/sample/calca-jeans.jpg",
      valor: 19990,           // R$ 199,90
      ativo: true,
      categoria_id: categoria.id,
      emPromocao: true,
      descontoPercent: 15,
      promoIniciaEm: starts,
      promoTerminaEm: ends,
    },
    create: {
      id: 1003,
      nome: "Calça Jeans Slim",
      imagem: "/images/sample/calca-jeans.jpg",
      valor: 19990,
      ativo: true,
      categoria_id: categoria.id,
      emPromocao: true,
      descontoPercent: 15,
      promoIniciaEm: starts,
      promoTerminaEm: ends,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
