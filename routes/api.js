// routes/api.js
const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const prisma = require('../lib/prisma');

/* ----------------------- Controllers (legado de produtos) ----------------------- */
const api = require('../controller/apiController');

/* --------------------------------- ROTAS PÚBLICAS -------------------------------- */
router.get('/produtos', api.index);
router.get('/produtos/:id', api.show);
router.get('/promo', api.promo);
router.get('/carrinho', api.carrinho);
router.get('/login', api.login);
router.get('/cep', api.cep);
router.get('/categorias', api.listCategorias);
router.get('/categorias/:id', api.getCategoria);

/* ---------------------------------- UTIL/HELPERS --------------------------------- */
function normalizeUser(u) {
  if (!u) return null;
  return {
    id: u.id || u._id || u.uuid || u.userId || String(u.email || ''),
    email: u.email || u.login || '',
    name: u.name || u.nome || u.fullname || null,
    role: u.role || u.superusuario || 'customer',
  };
}

function siteRequiredAuth(req, res, next) {
  const u =
    req.session?.siteUser ||
    req.session?.usuarioLogado ||
    req.session?.usuario ||
    req.user;
  if (!u) return res.status(401).json({ error: 'Não autenticado' });
  next();
}

function onlyDigits(s) {
  return String(s || '').replace(/\D/g, '');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function isValidCPF(cpfRaw) {
  const cpf = onlyDigits(cpfRaw);
  if (!cpf || cpf.length !== 11) return false;
  if (/^(\d)\1+$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== Number(cpf[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  if (d2 !== Number(cpf[10])) return false;

  return true;
}

/* ------------------------------------- CSRF -------------------------------------- */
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

/* ------------------------------------ AUTH --------------------------------------- */
router.post('/auth/register', ensureCsrf, async (req, res) => {
  try {
    const { nome, email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
    }

    const bcrypt = require('bcryptjs');
    const senhaHash = await bcrypt.hash(String(password), 10);

    const u = await prisma.usuarioComum.create({
      data: { nome: nome || null, email: String(email), senha: senhaHash },
      select: { id: true, email: true, nome: true },
    });

    const payload = { id: u.id, email: u.email || '', name: u.nome || null, role: 'customer' };

    return req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Falha ao criar sessão' });
      req.session.siteUser = payload;
      req.session.usuarioLogado = payload;
      req.session.save((err2) => {
        if (err2) return res.status(500).json({ error: 'Falha ao salvar sessão' });
        return res.json({ ok: true, user: payload });
      });
    });
  } catch (e) {
    if (e?.code === 'P2002') {
      return res.status(409).json({ error: 'Este e-mail já está em uso.' });
    }
    console.error('POST /api/auth/register ->', e);
    res.status(500).json({ error: 'Falha ao registrar' });
  }
});

router.post('/auth/login', ensureCsrf, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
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

    const userPayload = { id: user.id, email: user.email || '', name: user.nome || null, role: 'customer' };

    return req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Falha ao criar sessão' });
      req.session.siteUser = userPayload;
      req.session.usuarioLogado = userPayload;
      req.session.save((err2) => {
        if (err2) return res.status(500).json({ error: 'Falha ao salvar sessão' });
        return res.json({ ok: true, user: userPayload });
      });
    });
  } catch (e) {
    console.error('POST /api/auth/login ->', e);
    return res.status(500).json({ error: 'Falha no login' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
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

    const userPayload = { id: user.id, email: user.email || '', name: user.nome || null, role: 'customer' };

    return req.session.regenerate((err) => {
      if (err) return res.status(500).json({ error: 'Falha ao criar sessão' });
      req.session.siteUser = userPayload;
      req.session.usuarioLogado = userPayload;
      req.session.save((err2) => {
        if (err2) return res.status(500).json({ error: 'Falha ao salvar sessão' });
        return res.json({ ok: true, user: userPayload });
      });
    });
  } catch (e) {
    console.error('POST /api/login ->', e);
    return res.status(500).json({ error: 'Falha no login' });
  }
});

router.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid', { path: '/' });
    res.json({ ok: true });
  });
});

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

/* ---------------------------- PERFIL DO USUÁRIO ---------------------------- */
router.get('/site/profile', siteRequiredAuth, async (req, res) => {
  try {
    const raw =
      req.session.siteUser ||
      req.session.usuarioLogado ||
      req.session.usuario ||
      req.user;

    const id = String((raw && raw.id) || '');
    if (!id) return res.status(401).json({ error: 'Não autenticado' });

    const u = await prisma.usuarioComum.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        email: true,
        cep: true,
        endereco: true,
        cidade: true,
        estado: true,
        bairro: true,
        numero: true,
        celular: true,
        cpf: true,
      },
    });
    if (!u) return res.status(404).json({ error: 'Usuário não encontrado' });
    res.json({ user: u });
  } catch (e) {
    console.error('GET /api/site/profile ->', e);
    res.status(500).json({ error: 'Falha ao buscar perfil' });
  }
});

// PUT /api/site/profile -> atualiza dados do perfil (sem travar CEP)
router.put('/site/profile', siteRequiredAuth, async (req, res) => {
  try {
    const raw =
      req.session.siteUser ||
      req.session.usuarioLogado ||
      req.session.usuario ||
      req.user;

    const id = String((raw && raw.id) || '');
    if (!id) return res.status(401).json({ error: 'Não autenticado' });

    const {
      nome, email, cpf, celular, cep, endereco, numero, bairro, cidade, estado,
      senha, senha2,
    } = req.body || {};

    if (email !== undefined && !isValidEmail(email)) {
      return res.status(400).json({ error: 'E-mail inválido.' });
    }
    if (cpf !== undefined && cpf !== '' && !isValidCPF(cpf)) {
      return res.status(400).json({ error: 'CPF inválido.' });
    }

    // 🔧 CEP: aceita parcial. Se tiver 8 dígitos, salva; caso contrário salva null.
    let cepDigits = '';
    if (cep !== undefined) {
      cepDigits = onlyDigits(cep);
    }
    const cepToSave = cep !== undefined ? (cepDigits.length === 8 ? Number(cepDigits) : null) : undefined;

    // senha opcional
    let senhaHash = null;
    if (senha || senha2) {
      if (!senha || !senha2) {
        return res.status(400).json({ error: 'Preencha a senha e a confirmação.' });
      }
      if (String(senha) !== String(senha2)) {
        return res.status(400).json({ error: 'As senhas não conferem.' });
      }
      if (String(senha).length < 6) {
        return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
      }
      const bcrypt = require('bcryptjs');
      senhaHash = await bcrypt.hash(String(senha), 10);
    }

    const data = {
      ...(nome      !== undefined ? { nome: String(nome) } : {}),
      ...(email     !== undefined ? { email: String(email) } : {}),
      ...(cpf       !== undefined ? { cpf: onlyDigits(cpf) || null } : {}),
      ...(celular   !== undefined ? { celular: String(celular) } : {}),
      ...(cep       !== undefined ? { cep: cepToSave } : {}),
      ...(endereco  !== undefined ? { endereco: String(endereco) } : {}),
      ...(numero    !== undefined ? { numero: String(numero) } : {}),
      ...(bairro    !== undefined ? { bairro: String(bairro) } : {}),
      ...(cidade    !== undefined ? { cidade: String(cidade) } : {}),
      ...(estado    !== undefined ? { estado: String(estado) } : {}),
      ...(senhaHash ? { senha: senhaHash } : {}),
    };

    const u = await prisma.usuarioComum.update({
      where: { id },
      data,
      select: {
        id: true,
        nome: true,
        email: true,
        cep: true,
        endereco: true,
        cidade: true,
        estado: true,
        bairro: true,
        numero: true,
        celular: true,
        cpf: true,
      },
    });

    // mantém sessão coerente (se email/nome mudarem)
    req.session.siteUser = {
      ...(normalizeUser(raw) || {}),
      id: u.id,
      email: u.email || '',
      name: u.nome || null,
      role: 'customer',
    };
    req.session.usuarioLogado = req.session.siteUser;

    req.session.save(() => res.json({ user: u }));
  } catch (e) {
    if (e?.code === 'P2002') {
      return res.status(409).json({ error: 'Este e-mail já está em uso.' });
    }
    console.error('PUT /api/site/profile ->', e);
    res.status(500).json({ error: 'Falha ao atualizar perfil' });
  }
});

module.exports = router;
