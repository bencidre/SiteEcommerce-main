// routes/superadmin.js
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// 📂 garante pasta de upload
const uploadDir = path.join(__dirname, '../public/uploads');
fs.mkdirSync(uploadDir, { recursive: true });

// ⚙️ Multer com diskStorage: mantém extensão e salva em /public/uploads
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    const base = path.basename(file.originalname, ext).replace(/[^\w.-]/g, '_');
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${base}-${unique}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      return cb(new Error('Apenas imagens são permitidas'));
    }
    cb(null, true);
  }
});

// deps que o controller precisa
const prisma = require('../lib/prisma');
const axios = require('axios');

// sua classe
const SuperAdminController = require('../controller/administrador');

// instancia com deps
const admin = new SuperAdminController({ prisma, axios });

// ✅ middleware
const requireAdmin = require('../middlewares/auth/requireAdmin');
const onlyAdmin = requireAdmin({ allowEmails: [process.env.ADMIN_EMAIL] });

/** ------------------------------------------------------------------
 * Helper imagem principal
 * ------------------------------------------------------------------ */
function pickPrimaryImage(p) {
  const list = [];
  if (p.imagem) list.push(p.imagem);
  if (Array.isArray(p.imagens)) list.push(...p.imagens);
  if (p.imagens && typeof p.imagens === 'string') list.push(p.imagens);

  for (let c of list) {
    let v = typeof c === 'string'
      ? c
      : (c?.url || c?.path || c?.src || c?.imagem || c?.nomeArquivo || '');
    if (!v) continue;
    v = String(v).trim().replace(/\\/g, '/').replace(/^public\//i, '');
    if (/^https?:\/\//i.test(v)) return v;
    const m = v.match(/(?:^|\/)uploads\/(.+)$/i);
    if (m) return `/uploads/${m[1]}`;
    if (v.startsWith('/uploads/')) return v;
    if (v.startsWith('uploads/')) return `/${v}`;
    return `/uploads/${v.replace(/^\/+/, '')}`;
  }
  return null;
}

/* ----------------------------- helpers numéricos/flags ----------------------------- */
function toNumberOrNull(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  if (typeof v === 'object') {
    if (typeof v.toNumber === 'function') {
      try { return v.toNumber(); } catch {}
    }
    if (typeof v.toString === 'function') {
      const n = Number(String(v.toString()).replace(',', '.'));
      return Number.isFinite(n) ? n : null;
    }
  }
  return null;
}

function getPreco(p) {
  // 1º: tente campos já em REAIS (strings/decimals)
  const reais = toNumberOrNull(
    p.preco ?? p.price ?? p.precoProduto ?? p.preco_unitario ?? p.precoUnitario
  );
  if (reais != null) return reais;
  // 2º: fallback para p.valor (INT em CENTAVOS) -> converte pra REAIS
  const cents = toNumberOrNull(p.valor);
  return cents != null ? cents / 100 : null;
}
function getEstoque(p) {
  return toNumberOrNull(
    p.estoque ?? p.stock ?? p.quantidade ?? p.qtd ?? p.qtdEstoque ?? p.estoqueAtual
  );
}

function getAtivo(p) {
  if (typeof p.ativo === 'boolean') return p.ativo;
  if (p.isActive != null) return !!p.isActive;
  if (p.enabled != null) return !!p.enabled;
  const st = String(p.status || '').toLowerCase();
  if (st) return st !== 'inativo' && st !== 'desativado';
  return true; // default
}
/* ------------------------------------------------------------------------ */

// Dashboard / Auth
router.get('/admin', onlyAdmin, admin.administrador.bind(admin));
router.get('/loginempresa', admin.loginEmpresa.bind(admin));
router.post('/loginempresa', admin.loginEmpresaPost.bind(admin));

// Usuário admin (cadastro de empresa)
router.get('/enviocadastro', onlyAdmin, admin.criarUsuarioGet.bind(admin));
router.post('/enviocadastro', onlyAdmin, admin.criando.bind(admin));

// Produtos (views)
router.get('/produtos', onlyAdmin, admin.produtosAdmin.bind(admin));
router.get('/produtos/criar', onlyAdmin, admin.criarProdutosAdmin.bind(admin));
router.post('/produtos/criar', onlyAdmin, upload.any(), admin.criarProdutoAdminPost.bind(admin));
router.get('/produtos/:idProduto/edit', onlyAdmin, admin.produtoEditId.bind(admin));
router.post('/produtos/:idProduto/edit', onlyAdmin, upload.single('imagem'), admin.editProdutoId.bind(admin));
router.get('/produtos/:idProduto/remover', onlyAdmin, admin.removerProdutoAdmin.bind(admin));
router.get('/produtos/:idProduto', onlyAdmin, admin.verProuto.bind(admin));

// Categorias (views)
router.get('/categorias', onlyAdmin, admin.categoriaAdmin.bind(admin));
router.get('/categorias/criar', onlyAdmin, admin.categoriaCriar.bind(admin));
router.post('/categorias/criar', onlyAdmin, upload.single('imagemCategoria'), admin.categoriaCriarPost.bind(admin));
router.get('/categorias/:idCategoria/edit', onlyAdmin, admin.categoriaEditId.bind(admin));
router.post('/categorias/:idCategoria/edit', onlyAdmin, upload.single('imagemCategoria'), admin.categoriaEditPost.bind(admin));
router.get('/categorias/:idCategoria/remove', onlyAdmin, admin.categoriaRemoveId.bind(admin));
router.get('/categorias/:idCategoria', onlyAdmin, admin.categoriaId.bind(admin));

// Outros
router.get('/promo', onlyAdmin, admin.favorito.bind(admin));
router.get('/favoritar/:idProduto', onlyAdmin, admin.favoritar.bind(admin));
router.get('/json', admin.jsonPedido.bind(admin)); // pública

/* ------------------------------------------------------------------ */
/* 🧩 API JSON – Produtos (para o painel Next em /internal/superadmin) */
/* ------------------------------------------------------------------ */

// Lista produtos
router.get('/api/produtos', onlyAdmin, async (req, res) => {
  try {
    const q = ((req.query.q || req.query.busca || '') + '').trim();
    const take = Math.min(Math.max(parseInt(req.query.take, 10) || 100, 1), 1000);

    const where = q
      ? {
          OR: [
            { nome: { contains: q, mode: 'insensitive' } },
            { descricao: { contains: q, mode: 'insensitive' } },
            // { sku: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    const itens = await prisma.produto.findMany({
      where,
      include: { categoria: true },
      orderBy: { id: 'desc' },
      take,
    });

    res.json({
      produtos: itens.map((p) => ({
        id: p.id,
        nome: p.nome,
        preco: getPreco(p),
        estoque: getEstoque(p),
        ativo: getAtivo(p),
        categoria: p.categoria ? { id: p.categoria.id, nome: p.categoria.nome } : null,
        primaryImage: pickPrimaryImage(p),
      })),
    });
  } catch (err) {
    console.error('GET /superadmin/api/produtos ->', err);
    res.status(500).json({ error: 'Falha ao listar produtos' });
  }
});

// Produto por ID
router.get('/api/produtos/:id', onlyAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido' });

    const p = await prisma.produto.findUnique({
      where: { id },
      include: { categoria: true },
    });

    if (!p) return res.status(404).json({ error: 'Produto não encontrado' });

    res.json({
      produto: {
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        preco: getPreco(p),
        estoque: getEstoque(p),
        ativo: getAtivo(p),
        categoriaId: p.categoriaId ?? (p.categoria ? p.categoria.id : null),
        categoria: p.categoria ? { id: p.categoria.id, nome: p.categoria.nome } : null,
        imagem: p.imagem ?? null,
        imagens: p.imagens ?? null,
        primaryImage: pickPrimaryImage(p),
        sku: p.sku ?? null,
      },
    });
  } catch (err) {
    console.error('GET /superadmin/api/produtos/:id ->', err);
    res.status(500).json({ error: 'Falha ao buscar produto' });
  }
});

/* ------------------------------------------------------------------ */
/* 🧩 API JSON – Categorias (para /internal/superadmin)               */
/* ------------------------------------------------------------------ */

// normalizador simples de categoria
function normCategoria(c) {
  const id =
    c?.id ?? c?._id ?? c?.categoriaId ?? c?.idCategoria ?? c?.uuid ?? c?.codigo;
  const nome =
    c?.nome ?? c?.name ?? c?.titulo ?? c?.title ?? c?.label ?? c?.descricao ?? 'Categoria';
  return { id, nome };
}

// Lista categorias (suporta ?q= e ?take=)
router.get('/api/categorias', onlyAdmin, async (req, res) => {
  try {
    const q = ((req.query.q || req.query.busca || '') + '').trim();
    const take = Math.min(Math.max(parseInt(req.query.take, 10) || 200, 1), 1000);

    const where = q ? { nome: { contains: q, mode: 'insensitive' } } : {};

    const itens = await prisma.categoria.findMany({
      where,
      orderBy: { id: 'desc' },
      take,
    });

    res.json({
      categorias: itens.map((c) => {
        const n = normCategoria(c);
        return { id: n.id, nome: n.nome };
      }),
    });
  } catch (err) {
    console.error('GET /superadmin/api/categorias ->', err);
    res.status(500).json({ error: 'Falha ao listar categorias' });
  }
});

// Categoria por ID
router.get('/api/categorias/:id', onlyAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID inválido' });

    const c = await prisma.categoria.findUnique({ where: { id } });
    if (!c) return res.status(404).json({ error: 'Categoria não encontrada' });

    const n = normCategoria(c);
    res.json({ categoria: { id: n.id, nome: n.nome } });
  } catch (err) {
    console.error('GET /superadmin/api/categorias/:id ->', err);
    res.status(500).json({ error: 'Falha ao buscar categoria' });
  }
});

module.exports = router;
