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

// id do usuário (site) a partir da sessão
function getSiteUserId(req) {
  const raw =
    req.session?.siteUser ||
    req.session?.usuarioLogado ||
    req.session?.usuario ||
    req.user;
  return raw ? String(raw.id || '') : '';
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

/* -------- ADMIN GUARD -------- */
function isAdminFromSession(req) {
  const raw =
    req.session?.siteUser ||
    req.session?.usuarioLogado ||
    req.session?.usuario ||
    req.user;
  const role = (raw?.role || raw?.superusuario || '').toString().toLowerCase();
  const email = (raw?.email || '').toString().toLowerCase();
  const envAdmin = (process.env.ADMIN_EMAIL || '').toLowerCase();
  return role === 'admin' || (envAdmin && email && email === envAdmin);
}
function adminRequiredAuth(req, res, next) {
  if (!isAdminFromSession(req)) {
    return res.status(403).json({ error: 'Acesso restrito ao administrador' });
  }
  next();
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

// compat: POST /api/login sem CSRF (caso alguma tela antigo use)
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

    // CEP parcial: salva null se não tiver 8 dígitos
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

/* =========================
 * PROMOÇÕES (API nova)
 * ========================= */

function computeDiscounted(baseCents, pct, isActive) {
  if (!baseCents || !pct || !isActive) return baseCents || 0;
  const final = Math.round((Number(baseCents) * (100 - Number(pct))) / 100);
  return final < 0 ? 0 : final;
}
function isPromoWindowActive(p) {
  const now = new Date();
  const startOk = !p.promoIniciaEm || p.promoIniciaEm <= now;
  const endOk = !p.promoTerminaEm || p.promoTerminaEm >= now;
  return !!p.emPromocao && startOk && endOk;
}

// GET /api/promocoes?active=1&limit=24
router.get('/promocoes', async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(200, parseInt(String(req.query.limit || '24'), 10) || 24));
    const onlyActiveWindow = String(req.query.active || '0') !== '0';

    const now = new Date();
    const baseWhere = {
      ativo: true,                 // ✅ só produtos ativos
      quantidade: { gt: 0 },       // ✅ só com estoque
      emPromocao: true,
    };

    const where = onlyActiveWindow
      ? {
          ...baseWhere,
          AND: [
            { OR: [{ promoIniciaEm: null }, { promoIniciaEm: { lte: now } }] },
            { OR: [{ promoTerminaEm: null }, { promoTerminaEm: { gte: now } }] },
          ],
        }
      : baseWhere;

    const rows = await prisma.produto.findMany({
      where,
      take: limit,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true, nome: true, descricao: true, imagem: true,
        valor: true, emPromocao: true, descontoPercent: true,
        promoIniciaEm: true, promoTerminaEm: true,
        categoria: { select: { id: true, nome: true } },
      },
    });

    const produtos = rows.map((p) => {
      const active = isPromoWindowActive(p);
      const priceOriginalCents = p.valor || 0;
      const priceFinalCents = computeDiscounted(priceOriginalCents, p.descontoPercent || 0, active);
      return {
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        imagem: p.imagem,
        valor: priceFinalCents,
        valorOriginal: priceOriginalCents,
        descontoPercent: p.descontoPercent || 0,
        emPromocao: active,
        promoIniciaEm: p.promoIniciaEm,
        promoTerminaEm: p.promoTerminaEm,
        categoria: p.categoria,
      };
    });

    res.json({ produtos });
  } catch (e) {
    console.error('GET /api/promocoes ->', e);
    res.status(500).json({ error: 'Falha ao buscar promoções' });
  }
});

// Mirror usado pela Home: GET /api/products/on-sale
router.get('/products/on-sale', async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(200, parseInt(String(req.query.limit || '24'), 10) || 24));
    const now = new Date();
    const rows = await prisma.produto.findMany({
      where: {
        ativo: true,                 // ✅ só produtos ativos
        quantidade: { gt: 0 },       // ✅ só com estoque
        emPromocao: true,
        AND: [
          { OR: [{ promoIniciaEm: null }, { promoIniciaEm: { lte: now } }] },
          { OR: [{ promoTerminaEm: null }, { promoTerminaEm: { gte: now } }] },
        ],
      },
      take: limit,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true, nome: true, descricao: true, imagem: true,
        valor: true, emPromocao: true, descontoPercent: true,
        promoIniciaEm: true, promoTerminaEm: true,
        categoria: { select: { id: true, nome: true } },
      },
    });

    const products = rows.map((p) => {
      const active = isPromoWindowActive(p);
      const priceOriginalCents = p.valor || 0;
      const priceFinalCents = computeDiscounted(priceOriginalCents, p.descontoPercent || 0, active);
      return {
        id: p.id,
        nome: p.nome,
        descricao: p.descricao,
        imagem: p.imagem,
        valor: priceFinalCents,
        valorOriginal: priceOriginalCents,
        descontoPercent: p.descontoPercent || 0,
        emPromocao: active,
        promoIniciaEm: p.promoIniciaEm,
        promoTerminaEm: p.promoTerminaEm,
        categoria: p.categoria,
      };
    });

    res.json({ products });
  } catch (e) {
    console.error('GET /api/products/on-sale ->', e);
    res.status(500).json({ error: 'Falha ao buscar promoções' });
  }
});

/* =========================
 * FAVORITOS (usuário logado)
 * ========================= */

// helper: tenta detectar se o modelo tem usuario_id; se não tiver, faz fallback para "global"
async function favoritoFindUnique(userId, idProduto) {
  try {
    return await prisma.favoritoProduto.findUnique({
      where: { usuario_id_id_produto: { usuario_id: userId, id_produto: idProduto } },
      select: { id: true },
    });
  } catch {
    return null;
  }
}
async function favoritoFindByUserOrGlobal(userId, idProduto) {
  // 1) tenta (usuario_id, id_produto)
  try {
    return await prisma.favoritoProduto.findFirst({
      where: { usuario_id: userId, id_produto: idProduto },
      select: { id: true },
    });
  } catch {
    // 2) fallback: sem usuario_id (schema antigo) => global por produto
    try {
      return await prisma.favoritoProduto.findFirst({
        where: { id_produto: idProduto },
        select: { id: true },
      });
    } catch {
      return null;
    }
  }
}

// GET /api/favoritos -> { produtos: [...] }
router.get('/favoritos', siteRequiredAuth, async (req, res) => {
  try {
    const userId = getSiteUserId(req);
    let favs;

    // tenta filtrar por usuario_id
    try {
      favs = await prisma.favoritoProduto.findMany({
        where: {
          usuario_id: userId,
          // ✅ apenas produtos ativos e com estoque
          addfavo: { is: { ativo: true, quantidade: { gt: 0 } } },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id_produto: true,
          addfavo: {
            select: {
              id: true, nome: true, descricao: true, imagem: true,
              valor: true, emPromocao: true, descontoPercent: true,
              promoIniciaEm: true, promoTerminaEm: true,
              categoria: { select: { id: true, nome: true } },
            },
          },
        },
      });
    } catch {
      // schema antigo: sem usuario_id -> lista TODOS os favoritos (globais), ainda filtrando produto ativo/estoque
      favs = await prisma.favoritoProduto.findMany({
        where: {
          addfavo: { is: { ativo: true, quantidade: { gt: 0 } } },
        },
        orderBy: { id: 'desc' },
        select: {
          id_produto: true,
          addfavo: {
            select: {
              id: true, nome: true, descricao: true, imagem: true,
              valor: true, emPromocao: true, descontoPercent: true,
              promoIniciaEm: true, promoTerminaEm: true,
              categoria: { select: { id: true, nome: true } },
            },
          },
        },
      });
    }

    const produtos = (favs || [])
      .map(({ addfavo }) => {
        if (!addfavo) return null;
        const active = isPromoWindowActive(addfavo);
        const original = addfavo.valor || 0;
        const final = computeDiscounted(original, addfavo.descontoPercent || 0, active);
        return {
          id: addfavo.id,
          nome: addfavo.nome,
          descricao: addfavo.descricao,
          imagem: addfavo.imagem,
          valor: final,
          valorOriginal: original,
          descontoPercent: addfavo.descontoPercent || 0,
          emPromocao: active,
          categoria: addfavo.categoria,
        };
      })
      .filter(Boolean);

    res.json({ produtos });
  } catch (e) {
    console.error('GET /api/favoritos ->', e);
    res.status(500).json({ error: 'Falha ao buscar favoritos' });
  }
});

// POST /api/favoritos/:idProduto -> adiciona (idempotente)
router.post('/favoritos/:idProduto', siteRequiredAuth, async (req, res) => {
  try {
    const userId = getSiteUserId(req);
    const idProduto = parseInt(req.params.idProduto, 10);
    if (!Number.isFinite(idProduto)) return res.status(400).json({ error: 'Produto inválido' });

    // 1) tenta upsert pelo índice composto (schema novo)
    try {
      await prisma.favoritoProduto.upsert({
        where: { usuario_id_id_produto: { usuario_id: userId, id_produto: idProduto } },
        create: { usuario_id: userId, id_produto: idProduto },
        update: {},
      });
      return res.json({ ok: true });
    } catch {
      // 2) fallback: checa existência e cria
      const exists = await favoritoFindByUserOrGlobal(userId, idProduto);
      if (!exists) {
        try {
          // tenta criar com usuario_id
          await prisma.favoritoProduto.create({ data: { usuario_id: userId, id_produto: idProduto } });
        } catch {
          // cria sem usuario_id (global)
          await prisma.favoritoProduto.create({ data: { id_produto: idProduto } });
        }
      }
      return res.json({ ok: true });
    }
  } catch (e) {
    console.error('POST /api/favoritos/:idProduto ->', e);
    res.status(500).json({ error: 'Falha ao favoritar' });
  }
});

// DELETE /api/favoritos/:idProduto -> remove
router.delete('/favoritos/:idProduto', siteRequiredAuth, async (req, res) => {
  try {
    const userId = getSiteUserId(req);
    const idProduto = parseInt(req.params.idProduto, 10);
    if (!Number.isFinite(idProduto)) return res.status(400).json({ error: 'Produto inválido' });

    // 1) tenta apagar pelo índice composto (schema novo)
    try {
      await prisma.favoritoProduto.delete({
        where: { usuario_id_id_produto: { usuario_id: userId, id_produto: idProduto } },
      });
      return res.json({ ok: true });
    } catch {
      // 2) fallback: busca e apaga o primeiro encontrado
      try {
        const row = await favoritoFindByUserOrGlobal(userId, idProduto);
        if (row?.id) {
          await prisma.favoritoProduto.delete({ where: { id: row.id } });
        } else {
          // nada para deletar
        }
      } catch { /* ignora */ }
      return res.json({ ok: true });
    }
  } catch (e) {
    console.error('DELETE /api/favoritos/:idProduto ->', e);
    res.status(500).json({ error: 'Falha ao remover favorito' });
  }
});

// GET /api/favoritos/check/:idProduto -> { favorite: boolean }
router.get('/favoritos/check/:idProduto', siteRequiredAuth, async (req, res) => {
  try {
    const userId = getSiteUserId(req);
    const idProduto = parseInt(req.params.idProduto, 10);
    if (!Number.isFinite(idProduto)) return res.status(400).json({ error: 'Produto inválido' });

    // 1) tenta unique composto
    let f = await favoritoFindUnique(userId, idProduto);
    if (!f) {
      // 2) tenta (usuario_id, id_produto) ou fallback global
      f = await favoritoFindByUserOrGlobal(userId, idProduto);
    }

    res.json({ favorite: !!f });
  } catch (e) {
    console.error('GET /api/favoritos/check/:idProduto ->', e);
    res.status(500).json({ error: 'Falha ao checar favorito' });
  }
});

/* ===========================================
 * HISTÓRICO DE COMPRAS + RECOMPRA (perfil)
 * =========================================== */

// GET /api/site/orders
router.get('/site/orders', siteRequiredAuth, async (req, res) => {
  const userId = getSiteUserId(req);
  try {
    // caminho "novo": Pedido/PedidoItem (se existir no schema)
    try {
      const pedidos = await prisma.pedido.findMany({
        where: { usuario_id: userId },
        orderBy: { createdAt: 'desc' },
        include: {
          itens: {
            include: { produto: { select: { id: true, nome: true, imagem: true, valor: true } } },
          },
        },
      });
      const orders = pedidos.map((p) => ({
        id: p.id,
        numero: p.numero || String(p.id),
        status: p.status || null,
        total: p.total ?? p.itens.reduce((acc, it) => acc + (it.valor_unit * it.quantidade), 0),
        createdAt: p.createdAt,
        items: p.itens.map((it) => ({
          produtoId: it.produto_id,
          nome: it.produto?.nome,
          imagem: it.produto?.imagem,
          valorUnit: it.valor_unit,
          quantidade: it.quantidade,
        })),
      }));
      return res.json({ orders });
    } catch {
      // cai no fallback
    }

    // Fallback: agrupa carrinhos por numero_pedido
    const rows = await prisma.carrinho.findMany({
      where: { id_usuario: userId, numero_pedido: { not: null } },
      orderBy: [{ createdAt: 'desc' }],
    });

    const groups = new Map();
    for (const r of rows) {
      const num = r.numero_pedido || 'S/N';
      if (!groups.has(num)) groups.set(num, []);
      groups.get(num).push(r);
    }

    const orders = [];
    for (const [numero, items] of groups.entries()) {
      const createdAt = items[0]?.createdAt || new Date();
      const status = items[0]?.status || null;
      const total = items.reduce((acc, it) => acc + (parseInt(it.total || '0', 10) || 0), 0);
      orders.push({
        id: numero,
        numero,
        status,
        total,
        createdAt,
        items: items.map((it) => ({
          produtoId: it.id_produto || null,
          nome: it.produto || null,
          imagem: null,
          valorUnit: parseInt(it.valor || '0', 10) || 0,
          quantidade: parseInt(it.quantidade || '1', 10) || 1,
        })),
      });
    }

    res.json({ orders });
  } catch (e) {
    console.error('GET /api/site/orders ->', e);
    res.status(500).json({ error: 'Falha ao buscar pedidos' });
  }
});

// GET /api/site/orders/:id
router.get('/site/orders/:id', siteRequiredAuth, async (req, res) => {
  const userId = getSiteUserId(req);
  const id = req.params.id;
  try {
    // novo
    try {
      const pid = parseInt(id, 10);
      if (Number.isFinite(pid)) {
        const p = await prisma.pedido.findFirst({
          where: { id: pid, usuario_id: userId },
          include: { itens: { include: { produto: true } } },
        });
        if (p) {
          return res.json({
            order: {
              id: p.id,
              numero: p.numero || String(p.id),
              status: p.status || null,
              total: p.total ?? p.itens.reduce((acc, it) => acc + (it.valor_unit * it.quantidade), 0),
              createdAt: p.createdAt,
              items: p.itens.map((it) => ({
                produtoId: it.produto_id,
                nome: it.produto?.nome,
                imagem: it.produto?.imagem,
                valorUnit: it.valor_unit,
                quantidade: it.quantidade,
              })),
            },
          });
        }
      }
    } catch {}

    // fallback (Carrinho por numero_pedido)
    const items = await prisma.carrinho.findMany({
      where: { id_usuario: userId, numero_pedido: id },
      orderBy: [{ createdAt: 'asc' }],
    });
    if (!items.length) return res.status(404).json({ error: 'Pedido não encontrado' });

    const order = {
      id,
      numero: id,
      status: items[0]?.status || null,
      total: items.reduce((acc, it) => acc + (parseInt(it.total || '0', 10) || 0), 0),
      createdAt: items[0]?.createdAt || new Date(),
      items: items.map((it) => ({
        produtoId: it.id_produto || null,
        nome: it.produto || null,
        imagem: null,
        valorUnit: parseInt(it.valor || '0', 10) || 0,
        quantidade: parseInt(it.quantidade || '1', 10) || 1,
      })),
    };
    res.json({ order });
  } catch (e) {
    console.error('GET /api/site/orders/:id ->', e);
    res.status(500).json({ error: 'Falha ao buscar pedido' });
  }
});

// POST /api/site/orders/:id/rebuy -> retorna itens para o front re-adicionar ao carrinho local
router.post('/site/orders/:id/rebuy', siteRequiredAuth, async (req, res) => {
  const userId = getSiteUserId(req);
  const id = req.params.id;
  try {
    // novo
    try {
      const pid = parseInt(id, 10);
      if (Number.isFinite(pid)) {
        const p = await prisma.pedido.findFirst({
          where: { id: pid, usuario_id: userId },
          include: { itens: { include: { produto: true } } },
        });
        if (p) {
          const items = p.itens.map((it) => ({
            id: it.produto_id,
            nome: it.produto?.nome,
            imagem: it.produto?.imagem,
            valor: it.valor_unit,
            quantidade: it.quantidade,
          }));
          return res.json({ items });
        }
      }
    } catch {}

    // fallback (Carrinho)
    const itemsRows = await prisma.carrinho.findMany({
      where: { id_usuario: userId, numero_pedido: id },
    });
    if (!itemsRows.length) return res.status(404).json({ error: 'Pedido não encontrado' });

    const items = itemsRows.map((it) => ({
      id: it.id_produto,
      nome: it.produto,
      imagem: null,
      valor: parseInt(it.valor || '0', 10) || 0,
      quantidade: parseInt(it.quantidade || '1', 10) || 1,
    }));
    res.json({ items });
  } catch (e) {
    console.error('POST /api/site/orders/:id/rebuy ->', e);
    res.status(500).json({ error: 'Falha ao preparar recompra' });
  }
});

/* =========================
 * ADMIN: Pedidos de clientes
 * ========================= */

// GET /api/admin/orders
router.get('/admin/orders', adminRequiredAuth, async (req, res) => {
  try {
    // caminho normalizado (Pedido/PedidoItem)
    try {
      const pedidos = await prisma.pedido.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          usuario: { select: { id: true, email: true, nome: true } },
          itens: true,
        },
        take: 200,
      });
      const orders = pedidos.map((p) => ({
        id: p.id,
        numero: p.numero || String(p.id),
        status: p.status || null,
        total: p.total ?? p.itens.reduce((acc, it) => acc + (it.valor_unit * it.quantidade), 0),
        createdAt: p.createdAt,
        usuario: p.usuario ? { id: p.usuario.id, email: p.usuario.email, nome: p.usuario.nome } : null,
      }));
      return res.json({ orders });
    } catch {}

    // fallback (Carrinho agrupado por numero_pedido)
    const rows = await prisma.carrinho.findMany({
      orderBy: [{ createdAt: 'desc' }],
      take: 1000,
    });

    const usersById = new Map();
    try {
      const ids = Array.from(new Set(rows.map(r => r.id_usuario).filter(Boolean)));
      if (ids.length) {
        const users = await prisma.usuarioComum.findMany({
          where: { id: { in: ids } },
          select: { id: true, email: true, nome: true },
        });
        for (const u of users) usersById.set(u.id, u);
      }
    } catch {}

    const groups = new Map();
    for (const r of rows) {
      const num = r.numero_pedido || 'S/N';
      if (!groups.has(num)) groups.set(num, []);
      groups.get(num).push(r);
    }

    const orders = Array.from(groups.entries()).map(([numero, items]) => {
      const createdAt = items[0]?.createdAt || new Date();
      const status = items[0]?.status || null;
      const total = items.reduce((acc, it) => acc + (parseInt(it.total || '0', 10) || 0), 0);
      const uid = items[0]?.id_usuario || null;
      const u = uid ? usersById.get(uid) : null;
      return {
        id: numero,
        numero,
        status,
        total,
        createdAt,
        usuario: u ? { id: u.id, email: u.email, nome: u.nome } : null,
      };
    });

    res.json({ orders });
  } catch (e) {
    console.error('GET /api/admin/orders ->', e);
    res.status(500).json({ error: 'Falha ao buscar pedidos' });
  }
});

// PATCH /api/admin/orders/:id/dispatch  body: { dispatched: boolean }
router.patch('/admin/orders/:id/dispatch', adminRequiredAuth, async (req, res) => {
  const id = req.params.id;
  const dispatched = !!req.body?.dispatched;
  try {
    // normalizado
    try {
      const pid = parseInt(id, 10);
      if (Number.isFinite(pid)) {
        const p = await prisma.pedido.update({
          where: { id: pid },
          data: { status: dispatched ? 'despachado' : null },
          select: { id: true, status: true },
        });
        return res.json({ ok: true, order: { id: p.id, status: p.status || null } });
      }
    } catch {}

    // fallback (Carrinho por numero_pedido): atualiza status das linhas
    await prisma.carrinho.updateMany({
      where: { numero_pedido: id },
      data: { status: dispatched ? 'despachado' : null },
    });
    return res.json({ ok: true, order: { id, status: dispatched ? 'despachado' : null } });
  } catch (e) {
    console.error('PATCH /api/admin/orders/:id/dispatch ->', e);
    res.status(500).json({ error: 'Falha ao atualizar status' });
  }
});

module.exports = router;
