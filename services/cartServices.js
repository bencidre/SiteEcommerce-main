const { prisma } = require('../prisma'); // ajuste conforme seu projeto

async function updateCart({ idCarrinho, idProduto, quantidade, usuarioId }) {
  // 1️⃣ Buscar produto
  const produto = await prisma.produto.findUnique({
    where: { id: idProduto },
  });

  if (!produto) throw new Error("Produto não encontrado");
  if (!produto.ativo) throw new Error("Produto indisponível");
  if (produto.quantidade < quantidade)
    throw new Error("Quantidade solicitada maior que o estoque");

  // 2️⃣ Atualizar carrinho
  const carrinhoAtualizado = await prisma.carrinho.update({
    where: { id: idCarrinho },
    data: { quantidade },
  });

  return carrinhoAtualizado;
}

module.exports = { updateCart };
