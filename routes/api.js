// routes/api.js
const express = require('express');
const router = express.Router();

// ✅ pegue os delegates diretamente
const { Categoria, Produto } = require('../lib/prisma');

// GET /api/categorias
router.get('/categorias', async (_req, res) => {
  try {
    const categorias = await Categoria.findMany({ orderBy: { nome: 'asc' } });
    res.json({ categorias });
  } catch (e) {
    console.error('[GET /api/categorias]', e);
    res.status(500).json({ error: 'Erro ao listar categorias' });
  }
});

// GET /api/produtos
router.get('/produtos', async (_req, res) => {
  try {
    const produtos = await Produto.findMany({
      include: { categoria: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ produtos });
  } catch (e) {
    console.error('[GET /api/produtos]', e);
    res.status(500).json({ error: 'Erro ao listar produtos' });
  }
});

// GET /api/produtos/:id
router.get('/produtos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) return res.status(400).json({ error: 'id inválido' });

  try {
    const produto = await Produto.findUnique({
      where: { id },
      include: { categoria: true },
    });
    if (!produto) return res.status(404).json({ error: 'Produto não encontrado' });
    res.json({ produto });
  } catch (e) {
    console.error('[GET /api/produtos/:id]', e);
    res.status(500).json({ error: 'Erro ao buscar produto' });
  }
});

module.exports = router;
