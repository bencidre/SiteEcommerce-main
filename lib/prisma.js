// lib/prisma.js
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = {
  prisma,
  Usuario: prisma.usuario,
  UsuarioComum: prisma.usuarioComum,
  Produto: prisma.produto,
  Categoria: prisma.categoria,
  Carrinho: prisma.carrinho,
  Pedido: prisma.pedido,
  FavoritoProduto: prisma.favoritoProduto
};
