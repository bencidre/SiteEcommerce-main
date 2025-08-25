// routes/api.js
const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const prisma = require('../lib/prisma');

// Controllers já existentes (produtos/categorias/etc.)
const api = require('../controller/apiController');

/* ----------------------------- ROTAS PÚBLICAS ----------------------------- */
// Produtos
router.get('/produtos', api.index);
router.get('/produtos/:id', api.show);

// Promo
router.get('/promo', api.promo);

// Carrinho
router.get('/carrinho', api.carrinho);

// Usuários (GET legado que você já tinha no controller)
router.get('/login', api.login);

// CEP
router.get('/cep', api.cep);

// Categorias
router.get('/categorias', api.listCategorias);
router.get('/categorias/:id', api.getCategoria);

/* ----------------------------- AUTH DO SITE ------------------------------- */
function normalizeUser(u) {
  if (!u) return null;
  return {
    id: u.id || u._id || u.uuid || u.userId || String(u.email || ''),
    email: u.email || u.login || '',
    name: u.name || u.nome || u.fullname || null,
    role: u.role || u.superusuario || 'customer',
  };
}

/** CSRF (usado pelo AuthProvider antes do login) */
router.get('/auth/csrf', (req, res) => {
  const token = crypto.randomBytes(16).toString('hex');
  req.session.csrfToken = token;
  res.json({ csrfToken: token });
});

function ensureCsrf(req, res, next) {
  const hdr = req.get('x-csrf-token');
  if (!hdr || hdr !== req.session.csrfToken) {
    return res.status(403).json({ error: 'CSRF token inválido' });
  }
  next();
}

/**
 * POST /api/auth/login  (fluxo novo)
 * Body: { email, password }
 */
router.post('/auth/login', ensureCsrf, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }

    const user = await prisma.usuarioComum.findUnique({
      where: { email: String(email) },
      select: { id: true, email: true, nome: true, senha: true },
    });
    if (!user) return res.status(401).json({ error: 'Credenciais inválidas' });

    let ok = false;
    const hash = user.senha || '';
    if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
      try {
        const bcrypt = require('bcryptjs');
        ok = await bcrypt.compare(String(password), hash);
      } catch { ok = false; }
    } else {
      ok = String(password) === String(hash); // dev: senha em claro
    }
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });

    const userPayload = {
      id: user.id,
      email: user.email || '',
      name: user.nome || null,
      role: 'customer',
    };

    // ✅ Garante persistência da sessão antes da resposta
    return req.session.regenerate((err) => {
      if (err) {
        console.error('session.regenerate erro:', err);
        return res.status(500).json({ error: 'Falha ao criar sessão' });
      }
      req.session.siteUser = userPayload;
      req.session.usuarioLogado = userPayload; // compat

      req.session.save((err2) => {
        if (err2) {
          console.error('session.save erro:', err2);
          return res.status(500).json({ error: 'Falha ao salvar sessão' });
        }
        return res.json({ ok: true, user: userPayload });
      });
    });
  } catch (e) {
    console.error('POST /api/auth/login ->', e);
    return res.status(500).json({ error: 'Falha no login' });
  }
});

/**
 * POST /api/login  (compat legado sem CSRF)
 * Faz o mesmo que /api/auth/login para não quebrar telas antigas.
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }

    const user = await prisma.usuarioComum.findUnique({
      where: { email: String(email) },
      select: { id: true, email: true, nome: true, senha: true },
    });
    if (!user) return res.status(401).json({ error: 'Credenciais inválidas' });

    let ok = false;
    const hash = user.senha || '';
    if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
      try {
        const bcrypt = require('bcryptjs');
        ok = await bcrypt.compare(String(password), hash);
      } catch { ok = false; }
    } else {
      ok = String(password) === String(hash);
    }
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });

    const userPayload = {
      id: user.id,
      email: user.email || '',
      name: user.nome || null,
      role: 'customer',
    };

    // ✅ Mesma garantia de persistência no fluxo legado
    return req.session.regenerate((err) => {
      if (err) {
        console.error('session.regenerate erro:', err);
        return res.status(500).json({ error: 'Falha ao criar sessão' });
      }
      req.session.siteUser = userPayload;
      req.session.usuarioLogado = userPayload;

      req.session.save((err2) => {
        if (err2) {
          console.error('session.save erro:', err2);
          return res.status(500).json({ error: 'Falha ao salvar sessão' });
        }
        return res.json({ ok: true, user: userPayload });
      });
    });
  } catch (e) {
    console.error('POST /api/login ->', e);
    return res.status(500).json({ error: 'Falha no login' });
  }
});

/** Logout */
router.post('/auth/logout', (req, res) => {
  // limpa e invalida cookie de sessão
  const cookieName = (req.session?.cookie?.name) || 'connect.sid';
  req.session.destroy(() => {
    res.clearCookie(cookieName, { path: '/' });
    res.json({ ok: true });
  });
});

/** Sessão atual (usado por AuthProvider e SiteHeader) */
router.get('/auth/me', (req, res) => {
  const raw =
    req.session.siteUser ||
    req.session.usuarioLogado ||
    req.session.usuario ||
    req.user;
  const user = normalizeUser(raw);
  if (!user) return res.status(401).json({ error: 'Não autenticado' });
  return res.json({ user });
});

/** Compat: algumas partes chamam /api/site/me */
router.get('/site/me', (req, res) => {
  const raw =
    req.session.siteUser ||
    req.session.usuarioLogado ||
    req.session.usuario ||
    req.user;
  const user = normalizeUser(raw);
  if (!user) return res.status(401).json({ error: 'Não autenticado' });
  return res.json({ user });
});

module.exports = router;
