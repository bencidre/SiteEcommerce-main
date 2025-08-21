const axios = require('axios');
const prisma = require('../lib/prisma');

// 🔒 Produtos visíveis ao público
const PUBLIC_PRODUCT_FILTER = { ativo: true, quantidade: { gt: 0 } };

// ================== PRODUTOS ==================
async function index(req, res) {
  try {
    const produtos = await prisma.produto.findMany({
      where: PUBLIC_PRODUCT_FILTER,
      orderBy: { createdAt: 'desc' },
      include: { categoria: true } // inclui categoria para detalhes
    });
    res.send({ produtos });
  } catch (error) {
    console.error('[api.index]', error);
    res.sendStatus(404);
  }
}

async function show(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const produto = await prisma.produto.findUnique({
      where: { id },
      include: { categoria: true } // inclui categoria
    });

    if (!produto) {
      return res.status(404).send({ error: 'Produto não encontrado' });
    }

    res.send({ produto });
  } catch (error) {
    console.error('[api.show]', error);
    res.sendStatus(500);
  }
}

async function promo(req, res) {
  try {
    const favoritos = await prisma.favoritoProduto.findMany({
      where: { addfavo: { is: PUBLIC_PRODUCT_FILTER } },
      include: { addfavo: true },
      orderBy: { id: 'desc' },
    });

    const products = favoritos.map(f => f.addfavo).filter(Boolean);
    res.send({ products });
  } catch (error) {
    console.error('[api.promo]', error);
    res.sendStatus(404);
  }
}

// ================== CARRINHO ==================
async function carrinho(req, res) {
  try {
    const page = Number.parseInt(req.query.page, 10) || 0;
    const usuario = req.session?.usuarioLogado?.id || null;
    const PAGE_SIZE = 4;

    const allItems = await prisma.carrinho.findMany({
      where: { usuario_id: usuario },
      include: { produto: true },
      orderBy: { createdAt: 'desc' },
    });

    const validItems = allItems.filter(item => item.produto?.ativo && item.produto.quantidade > 0);
    const invalidItems = allItems.filter(item => !item.produto?.ativo || item.produto.quantidade <= 0);

    const orders = validItems.map(item => ({ ...item, indisponivel: false }))
      .concat(invalidItems.map(item => ({ ...item, indisponivel: true })));

    const total = validItems.length;
    const paginatedOrders = orders.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const totalPages = Math.ceil(total / PAGE_SIZE);

    res.render('usuariocomum/admin-usuario-pedido', {
      totalPages,
      orders: paginatedOrders,
      usuario,
    });
  } catch (error) {
    console.error('[api.carrinho]', error);
    res.send(error);
  }
}

// ================== USUÁRIOS ==================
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

// ================== CEP ==================
async function cep(req, res) {
  try {
    const r = await axios.get('https://viacep.com.br/ws/01001000/json');
    res.send(r.data);
  } catch (error) {
    console.error('[api.cep]', error);
    res.sendStatus(404);
  }
}

// ================== CATEGORIAS ==================
async function listCategorias(req, res) {
  try {
    const categorias = await prisma.categoria.findMany({
      orderBy: { nome: 'asc' },
      include: {
        produtos: {
          where: PUBLIC_PRODUCT_FILTER
        }
      }
    });
    res.send({ categorias });
  } catch (error) {
    console.error('[api.listCategorias]', error);
    res.sendStatus(500);
  }
}

async function getCategoria(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const categoria = await prisma.categoria.findUnique({
      where: { id },
      include: {
        produtos: { where: PUBLIC_PRODUCT_FILTER }
      }
    });

    if (!categoria) return res.status(404).send({ error: 'Categoria não encontrada' });
    res.send({ categoria });
  } catch (error) {
    console.error('[api.getCategoria]', error);
    res.sendStatus(500);
  }
}

module.exports = { 
  index, show, promo, carrinho, login, cep, 
  listCategorias, getCategoria 
};
