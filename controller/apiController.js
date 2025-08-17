// controller/apiController.js
const axios = require('axios');
const prisma = require('../lib/prisma');

// 🔒 Produtos visíveis ao público
const PUBLIC_PRODUCT_FILTER = { ativo: true, quantidade: { gt: 0 } };

async function index(req, res) {
  try {
    const produtos = await prisma.produto.findMany({
      where: PUBLIC_PRODUCT_FILTER,
      orderBy: { createdAt: 'desc' },
      // include: { categoria: true }, // habilite se precisar
    });
    res.send({ produtos });
  } catch (error) {
    console.error('[api.index]', error);
    res.sendStatus(404);
  }
}

async function promo(req, res) {
  try {
    // Busca favoritos cujos produtos estejam públicos
    const favoritos = await prisma.favoritoProduto.findMany({
      where: { addfavo: { is: PUBLIC_PRODUCT_FILTER } }, // 👈 ajuste aqui
      include: { addfavo: true },
      orderBy: { id: 'desc' },
    });

    // Retorna somente os produtos
    const products = favoritos.map(f => f.addfavo).filter(Boolean);
    res.send({ products });
  } catch (error) {
    console.error('[api.promo]', error);
    res.sendStatus(404);
  }
}

async function carrinho(req, res) {
  try {
    const page = Number.parseInt(req.query.page, 10) || 0;
    const usuario = req.session?.usuarioLogado?.id || null;

    const PAGE_SIZE = 4;
    const total = await prisma.carrinho.count();
    const orders = await prisma.carrinho.findMany({
      skip: page * PAGE_SIZE,
      take: PAGE_SIZE,
      orderBy: { createdAt: 'desc' },
    });

    const totalPages = Math.ceil(total / PAGE_SIZE);
    res.render('usuariocomum/admin-usuario-pedido', {
      totalPages,
      orders,
      usuario,
    });
  } catch (error) {
    console.error('[api.carrinho]', error);
    res.send(error);
  }
}

async function login(req, res) {
  try {
    const usuarios = await prisma.usuarioComum.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.send({ usuarios });
  } catch (error) {
    console.error('[api.login]', error);
    res.sendStatus(404);
  }
}

async function cep(req, res) {
  try {
    const r = await axios.get('https://viacep.com.br/ws/01001000/json');
    res.send(r.data);
  } catch (error) {
    console.error('[api.cep]', error);
    res.sendStatus(404);
  }
}

module.exports = { index, promo, carrinho, login, cep };
