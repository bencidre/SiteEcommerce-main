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

// Produtos
router.get('/produtos', onlyAdmin, admin.produtosAdmin.bind(admin));
router.get('/produtos/criar', onlyAdmin, admin.criarProdutosAdmin.bind(admin));

// ⬇️ AQUI: múltiplas imagens no campo "imagens"
router.post(
  '/produtos/criar',
  onlyAdmin,
  upload.any(),
  admin.criarProdutoAdminPost.bind(admin)
);

router.get('/produtos/:idProduto/edit', onlyAdmin, admin.produtoEditId.bind(admin));
// mantém single "imagem" na edição (se seu form de edição usar "imagens", troque para array tb)
router.post('/produtos/:idProduto/edit', onlyAdmin, upload.single('imagem'), admin.editProdutoId.bind(admin));
router.get('/produtos/:idProduto/remover', onlyAdmin, admin.removerProdutoAdmin.bind(admin));
router.get('/produtos/:idProduto', onlyAdmin, admin.verProuto.bind(admin)); // mantém o nome que está no controller

// Categorias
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

module.exports = router;
