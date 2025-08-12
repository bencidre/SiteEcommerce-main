// controller/apiController.js
const axios = require('axios');
const prisma = require('../lib/prisma');

async function index(req, res) {
  try {
    const produtos = await prisma.produto.findMany();
    res.send({ produtos });
  } catch (error) {
    res.sendStatus(404);
  }
}

async function promo(req, res) {
  try {
    const products = await prisma.favoritoProduto.findMany({
      include: { addfavo: true },
    });
    res.send({ products });
  } catch (error) {
    res.sendStatus(404);
  }
}

async function carrinho(req, res) {
  try {
    const page = parseInt(req.query.page) || 0;
    const usuario = req.session.usuarioLogado.id;

    const total = await prisma.carrinho.count();
    const orders = await prisma.carrinho.findMany({
      skip: page * 4,
      take: 4,
    });

    const totalPages = Math.ceil(total / 4);
    res.render('usuariocomum/admin-usuario-pedido', {
      totalPages,
      orders,
      usuario,
    });
  } catch (error) {
    res.send(error);
  }
}

async function login(req, res) {
  try {
    const usuarios = await prisma.usuarioComum.findMany();
    res.send({ usuarios });
  } catch (error) {
    res.sendStatus(404);
  }
}

async function cep(req, res) {
  try {
    const r = await axios.get('https://viacep.com.br/ws/01001000/json');
    res.send(r.data);
  } catch (error) {
    res.sendStatus(404);
  }
}

module.exports = { index, promo, carrinho, login, cep };
