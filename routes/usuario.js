// routes/usuario.js
const express = require('express');
const router = express.Router();

const requireAuth = require('../middlewares/auth/requireAuth');
const auth = require('../controller/usuario/auth.controller');
const usuario = require('../controller/usuario/usuario.controller');
const prisma = require('../lib/prisma');
const Email = require('../services/email.service');
const bcrypt = require('bcrypt');

const DEV = process.env.NODE_ENV !== 'production';

// ==========================
// Helpers de autenticação
// ==========================
async function findUsuario(emailNorm) {
  // MySQL costuma ser case-insensitive pela collation, mas tentamos os dois jeitos
  try {
    return await prisma.usuario.findUnique({ where: { email: emailNorm } });
  } catch {
    try {
      return await prisma.usuario.findFirst({
        where: { email: { equals: emailNorm, mode: 'insensitive' } },
      });
    } catch {
      return await prisma.usuario.findFirst({ where: { email: emailNorm } }).catch(() => null);
    }
  }
}

async function findUsuarioComum(emailNorm) {
  try {
    return await prisma.usuarioComum.findUnique({ where: { email: emailNorm } });
  } catch {
    try {
      return await prisma.usuarioComum.findFirst({
        where: { email: { equals: emailNorm, mode: 'insensitive' } },
      });
    } catch {
      return await prisma.usuarioComum.findFirst({ where: { email: emailNorm } }).catch(() => null);
    }
  }
}

function roleFromSuperusuario(su) {
  if (typeof su === 'string') return su.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER';
  if (typeof su === 'boolean') return su ? 'ADMIN' : 'USER';
  return 'USER';
}

// ==========================
// Rotas públicas
// ==========================
router.get('/', usuario.index);
router.get('/login', auth.login);
router.post('/login', auth.loginPost);
router.get('/logout', auth.logout);

// --------------------------
// Login JSON (para o Next)
// --------------------------
router.post('/api/login', express.json(), async (req, res) => {
  try {
    const { email = '', password = '' } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Campos obrigatórios.' });
    }
    const emailNorm = String(email).trim();

    if (DEV) console.log('[login] tentando', emailNorm);

    // 1) Tenta na tabela de admins (Usuario)
    const admin = await findUsuario(emailNorm);
    if (admin?.senha) {
      const ok = /^\$2[aby]\$/.test(String(admin.senha))
        ? await bcrypt.compare(password, String(admin.senha))
        : password === String(admin.senha); // fallback (não deve ser necessário)
      if (ok) {
        const role = roleFromSuperusuario(admin.superusuario);
        if (DEV) console.log('[login] ok em Usuario ->', role);
        return res.json({
          id: admin.id,
          email: admin.email,
          name: admin.nome ?? null,
          role,
        });
      }
      if (DEV) console.log('[login] senha incorreta em Usuario');
    }

    // 2) Tenta na tabela de usuário comum (UsuarioComum)
    const comum = await findUsuario(emailNorm);
    const comum2 = comum?.email ? comum : await findUsuarioComum(emailNorm); // evita duplicar query se já achou por acaso
    if (comum2?.senha) {
      const ok = /^\$2[aby]\$/.test(String(comum2.senha))
        ? await bcrypt.compare(password, String(comum2.senha))
        : password === String(comum2.senha);
      if (ok) {
        if (DEV) console.log('[login] ok em UsuarioComum -> USER');
        return res.json({
          id: comum2.id,
          email: comum2.email,
          name: comum2.nome ?? null,
          role: 'USER',
        });
      }
      if (DEV) console.log('[login] senha incorreta em UsuarioComum');
    }

    if (DEV) console.log('[login] Credenciais inválidas');
    return res.status(401).json({ error: 'Credenciais inválidas' });
  } catch (e) {
    console.error('[POST /api/login]', e);
    return res.status(500).json({ error: 'Erro ao autenticar' });
  }
});

// ==========================
// DEV helpers (somente DEV)
// ==========================
if (DEV) {
  router.get('/api/ping', (_req, res) => res.json({ ok: true, from: 'usuario-router' }));

  // Inspeção rápida do modelo (param opcional ?tabela=usuario|usuarioComum)
  router.get('/api/dev/model-info', async (req, res) => {
    try {
      const tabela = (req.query.tabela || 'usuario').toString();
      const model =
        tabela === 'usuarioComum' ? prisma.usuarioComum :
        tabela === 'usuario' ? prisma.usuario : null;

      if (!model) return res.status(400).json({ ok: false, error: 'tabela inválida' });

      const sample = await model.findFirst();
      if (!sample) return res.json({ ok: true, tabela, hasSample: false, note: 'Sem registros.' });

      return res.json({ ok: true, tabela, hasSample: true, keys: Object.keys(sample), sample });
    } catch (e) {
      return res.status(500).json({ ok: false, error: String(e?.message || e) });
    }
  });

  // Cria/atualiza usuário em uma tabela específica (?tabela=usuario|usuarioComum)
  // default: usuarioComum
  router.post('/api/dev/create-user', express.json(), async (req, res) => {
    try {
      const {
        email = '',
        password = '',
        nome = 'Usuário',
        superusuario = 'USER', // só faz sentido para "usuario"; ignorado em "usuarioComum"
      } = req.body || {};
      const tabela = (req.query.tabela || 'usuarioComum').toString();

      const emailNorm = String(email).trim();
      if (!emailNorm || !password) {
        return res.status(400).json({ error: 'email e password são obrigatórios' });
      }
      const hash = await bcrypt.hash(String(password), 12);

      if (tabela === 'usuario') {
        // normaliza superusuario: 'ADMIN' | 'USER'
        const suStr = (typeof superusuario === 'boolean')
          ? (superusuario ? 'ADMIN' : 'USER')
          : (String(superusuario).toUpperCase() === 'ADMIN' ? 'ADMIN' : 'USER');

        // upsert "Usuario"
        let existing = await findUsuario(emailNorm);
        const data = { email: emailNorm, nome, superusuario: suStr, senha: hash };

        const saved = existing
          ? await prisma.usuario.update({ where: { id: existing.id }, data })
          : await prisma.usuario.create({ data });

        return res.json({ ok: true, tabela, id: saved.id, email: saved.email, superusuario: saved.superusuario });
      }

      if (tabela === 'usuarioComum') {
        // upsert "UsuarioComum"
        let existing = await findUsuarioComum(emailNorm);
        const data = { email: emailNorm, nome, senha: hash };

        const saved = existing
          ? await prisma.usuarioComum.update({ where: { id: existing.id }, data })
          : await prisma.usuarioComum.create({ data });

        return res.json({ ok: true, tabela, id: saved.id, email: saved.email });
      }

      return res.status(400).json({ error: "Parâmetro 'tabela' inválido. Use 'usuario' ou 'usuarioComum'." });
    } catch (e) {
      console.error('[POST /api/dev/create-user]', e);
      return res.status(500).json({ error: 'Erro ao criar/atualizar usuário', detail: String(e?.message || e) });
    }
  });

  // Define/força a senha — ?tabela=usuario|usuarioComum (default usuarioComum)
  router.post('/api/dev/set-password', express.json(), async (req, res) => {
    try {
      const { email = '', password = '' } = req.body || {};
      const tabela = (req.query.tabela || 'usuarioComum').toString();

      if (!email || !password) {
        return res.status(400).json({ error: 'Campos obrigatórios.' });
      }
      const emailNorm = String(email).trim();
      const newHash = await bcrypt.hash(String(password), 12);

      if (tabela === 'usuario') {
        const existing = await findUsuario(emailNorm);
        if (!existing) return res.status(404).json({ error: 'Usuário não encontrado (usuario)' });
        const updated = await prisma.usuario.update({
          where: { id: existing.id },
          data: { senha: newHash },
        });
        return res.json({ ok: true, tabela, id: updated.id, email: updated.email });
      }

      if (tabela === 'usuarioComum') {
        const existing = await findUsuarioComum(emailNorm);
        if (!existing) return res.status(404).json({ error: 'Usuário não encontrado (usuarioComum)' });
        const updated = await prisma.usuarioComum.update({
          where: { id: existing.id },
          data: { senha: newHash },
        });
        return res.json({ ok: true, tabela, id: updated.id, email: updated.email });
      }

      return res.status(400).json({ error: "Parâmetro 'tabela' inválido. Use 'usuario' ou 'usuarioComum'." });
    } catch (e) {
      console.error('[POST /api/dev/set-password]', e);
      return res.status(500).json({ error: 'Falha ao definir senha', detail: String(e?.message || e) });
    }
  });
}

// ==========================
// Demais rotas existentes
// ==========================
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
      prisma.produto.findMany({
        where: { ativo: true, quantidade: { gt: 0 } },
        include: { categoria: true },
        orderBy: { createdAt: 'desc' },
      }),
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
    const produto = await prisma.produto.findUnique({
      where: { id },
      include: { categoria: true }
    });

    if (!produto || !produto.ativo || (produto.quantidade ?? 0) <= 0) {
      // pode redirecionar ou 404 — escolha o que seu app já usa
      return res.status(404).render('erro-validacao', { mensagemErro: 'Produto indisponível' });
    }
    if (!produto) return res.status(404).render('form-servico-erro', { mensagemErro: 'Produto não encontrado.' });

    const normalizeUrl = (p) => {
      if (!p) return null;
      let u = String(p).replace(/^public[\\/]/i, '').replace(/\\/g, '/');
      if (!u.startsWith('/')) u = '/' + u;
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

// Protegidas
router.get('/admin', requireAuth, usuario.admin);
router.get('/cadastro/edit/:id', requireAuth, usuario.editUsuarioGet);
router.post('/cadastro/edit/:id', requireAuth, usuario.editUsuarioPost);

module.exports = router;
