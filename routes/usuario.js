// routes/usuario.js
const express = require('express');
const router = express.Router();

const requireAuth = require('../middlewares/auth/requireAuth');
const auth = require('../controller/usuario/auth.controller');
const usuario = require('../controller/usuario/usuario.controller');
const prisma = require('../lib/prisma');
const Email = require('../services/email.service');

// --- Públicas ---
router.get('/', usuario.index);
router.get('/login', auth.login);
router.post('/login', auth.loginPost);
router.get('/logout', auth.logout);

router.get('/cadastro', auth.cadastro);
router.post('/cadastro', auth.cadastroPost);

// Contato
router.get('/contato', (req, res) => res.render('contato'));
router.post('/contato', async (req, res) => {
  try {
    const { nome = '', email = '', mensagem = '' } = req.body || {};
    if (!nome.trim() || !email.trim() || !mensagem.trim()) {
      req.flash?.('error', 'Preencha todos os campos obrigatórios.');
      return res.redirect('/contato');
    }
    await Email.send({
      to: process.env.CONTACT_TO || process.env.SMTP_USER,
      subject: `Contato do site — ${nome}`,
      vars: { titulo: 'Nova mensagem de contato', nome, email, mensagem, appName: process.env.APP_NAME || 'Site E-commerce' },
    });
    req.flash?.('success', 'Mensagem enviada com sucesso!');
    return res.redirect('/contato');
  } catch (e) {
    console.error('[POST /contato]', e);
    req.flash?.('error', 'Erro ao enviar mensagem. Tente novamente.');
    return res.redirect('/contato');
  }
});

// Lista pública de produtos
router.get('/produtos', async (_req, res) => {
  try {
    const [produtos, categoria] = await Promise.all([
      prisma.produto.findMany({ include: { categoria: true } }),
      prisma.categoria.findMany(),
    ]);
    return res.render('index', { produtos, categoria });
  } catch (e) {
    console.error('[GET /produtos]', e);
    return res.status(500).render('form-servico-erro', { mensagemErro: 'Erro ao carregar produtos.' });
  }
});

// Detalhe público do produto
router.get('/produtos/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const produto = await prisma.produto.findUnique({ where: { id }, include: { categoria: true } });
    if (!produto) return res.status(404).render('form-servico-erro', { mensagemErro: 'Produto não encontrado.' });

    const normalizeUrl = (p) => {
      if (!p) return null;
      // remove "public/" do começo, troca "\" por "/", garante uma barra inicial
      let u = String(p).replace(/^public[\\/]/i, '').replace(/\\/g, '/');
      if (!u.startsWith('/')) u = '/' + u;
      // se ficou só o filename, prefixa /uploads
      if (!u.startsWith('/uploads/')) u = '/uploads/' + u.replace(/^\//, '');
      return u;
    };

    const imgUrl = normalizeUrl(produto.imagem);
    return res.render('produtos/detalhe', { produto, imgUrl });
  } catch (e) {
    console.error('[GET /produtos/:id]', e);
    return res.status(500).render('form-servico-erro', { mensagemErro: 'Erro ao carregar produto.' });
  }
});


// --- Protegidas ---
router.get('/admin', requireAuth, usuario.admin);
router.get('/cadastro/edit/:id', requireAuth, usuario.editUsuarioGet);
router.post('/cadastro/edit/:id', requireAuth, usuario.editUsuarioPost);

module.exports = router;
