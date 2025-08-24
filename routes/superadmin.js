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

// ✅ middleware: usa o requireAdmin modular (e INVOCADO)
const requireAdmin = require('../middlewares/auth/requireAdmin');
const onlyAdmin = requireAdmin({ allowEmails: [process.env.ADMIN_EMAIL] });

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
router.get('/produtos/:idProduto', onlyAdmin, admin.verProuto.bind(admin)); // mantém o nome que está no controller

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
router.get('/json', admin.jsonPedido.bind(admin)); // pública (ajuste se quiser proteger)

/* ------------------------------------------------------------------ */
/* 🧩 API JSON – Produtos (para o painel Next em /internal/superadmin) */
/* ------------------------------------------------------------------ */

// Lista produtos (JSON) — suporta ?q= ou ?busca= e ?take=
router.get('/api/produtos', onlyAdmin, async (req, res) => {
  try {
    const q = ((req.query.q || req.query.busca || '') + '').trim();
    const take = Math.min(Math.max(parseInt(req.query.take, 10) || 100, 1), 1000);

    const where = q
      ? {
          OR: [
            { nome: { contains: q, mode: 'insensitive' } },
            { descricao: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};

    // ⚠️ Ajuste 'produto'/'categoria' se seus modelos Prisma tiverem outros nomes/casos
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
        preco: p.preco,
        estoque: p.estoque,
        ativo: p.ativo ?? true,
        categoria: p.categoria ? { id: p.categoria.id, nome: p.categoria.nome } : null,
      })),
    });
  } catch (err) {
    console.error('GET /superadmin/api/produtos ->', err);
    res.status(500).json({ error: 'Falha ao listar produtos' });
  }
});

// Produto por ID (JSON)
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
        preco: p.preco,
        estoque: p.estoque,
        ativo: p.ativo ?? true,
        categoriaId: p.categoriaId ?? (p.categoria ? p.categoria.id : null),
        categoria: p.categoria ? { id: p.categoria.id, nome: p.categoria.nome } : null,
        imagens: p.imagens ?? null, // se existir no schema
        sku: p.sku ?? null,         // se existir no schema
      },
    });
  } catch (err) {
    console.error('GET /superadmin/api/produtos/:id ->', err);
    res.status(500).json({ error: 'Falha ao buscar produto' });
  }
});

module.exports = router;
