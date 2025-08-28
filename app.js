// app.js
require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const session = require('express-session');
const passport = require('passport');
const flash = require('express-flash');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client'); // ✅ Prisma no topo
const prisma = new PrismaClient();

// Routers
const apiRouter = require('./routes/api');
const usuarioRouter = require('./routes/usuario');
const superadminRouter = require('./routes/superadmin');
const pedidosRouter = require('./routes/pedidos');
const passRouter = require('./routes/pass');

const app = express();
app.disable('x-powered-by');

/* ---------------------------- View engine ---------------------------- */
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

/* ------------------------------ Logging ------------------------------ */
app.use(logger('dev'));

/* -------------------------------- CORS ------------------------------- */
/** Aceita 1+ origens (ex.: HTTP dev, IP da LAN, etc.). Separe por vírgula na env. */
const RAW_ORIGINS = process.env.FRONT_ORIGIN || 'http://localhost:3001';
const ALLOWED_ORIGINS = RAW_ORIGINS.split(',').map(s => s.trim()).filter(Boolean);

const corsOptions = {
  origin(origin, cb) {
    // requests sem Origin (SSR/fetch interno) são permitidos
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
  methods: ['GET','HEAD','PUT','PATCH','POST','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-CSRF-Token','Cookie'],
};

app.use(cors(corsOptions));
// preflight com as MESMAS opções
app.options('*', cors(corsOptions));
console.log('[CORS] ALLOWED_ORIGINS =', ALLOWED_ORIGINS);

/* --------------------------- Body parsers ---------------------------- */
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/* --------------------------- Cookies/Sessão -------------------------- */
const COOKIE_SECURE = String(process.env.COOKIE_SECURE || 'false') === 'true';
const COOKIE_SAMESITE = (process.env.COOKIE_SAMESITE || 'lax'); // 'lax' | 'strict' | 'none'

// se usar secure cookies atrás de proxy (nginx/heroku), ative trust proxy
if (COOKIE_SECURE) {
  app.set('trust proxy', 1);
}

app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET || '1212',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: COOKIE_SECURE,     // true somente em HTTPS
      sameSite: COOKIE_SAMESITE, // 'none' exige secure: true
      httpOnly: true,
    },
  })
);

/* ------------------------- Flash & Passport -------------------------- */
app.use(flash());
app.use(passport.initialize());
app.use(passport.session());

/* -------------------------- Arquivos estáticos ----------------------- */
// Serve toda a pasta public (CSS, JS, etc.)
app.use(express.static(path.join(__dirname, 'public')));

// Serve /uploads de forma explícita (garante rota estável)
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'public', 'uploads'), { maxAge: '7d' })
);

/* --------------- Locals para views (estado de sessão) ---------------- */
app.use((req, res, next) => {
  res.locals.estaLogado = req.session.estaLogado;
  res.locals.usuarioLogado = req.session.usuarioLogado;
  next();
});

// Defaults seguros para views que esperam arrays
app.use((req, res, next) => {
  if (typeof res.locals.categoria === 'undefined') res.locals.categoria = [];
  if (typeof res.locals.produtos === 'undefined') res.locals.produtos = [];
  next();
});

/* --- INÍCIO: rotas utilitárias e de promoção (antes de montar routers) --- */

// Healthcheck (útil p/ testar se o backend está de pé)
app.get(['/api/_health', '/superadmin/api/_health'], (req, res) => {
  res.json({ ok: true });
});

// Helpers locais
function clampPercent(n) {
  return Math.max(1, Math.min(90, Math.round(Number(n) || 0)));
}
function toDateOrNull(v) {
  if (v == null || v === '') return null;
  const d = new Date(String(v));
  return isNaN(d.getTime()) ? null : d;
}

// GET estado da promoção do produto (duas rotas/aliases)
app.get(
  ['/api/produtos/:id/promocao', '/superadmin/api/produtos/:id/promocao'],
  async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'ID inválido' });

      const produto = await prisma.produto.findUnique({
        where: { id },
        select: {
          id: true,
          emPromocao: true,
          descontoPercent: true,
          promoIniciaEm: true,
          promoTerminaEm: true,
        },
      });

      if (!produto) return res.status(404).json({ error: 'Produto não encontrado' });
      return res.json(produto);
    } catch (e) {
      console.error('[GET promo]', e);
      return res.status(500).json({ error: 'Erro interno' });
    }
  }
);

// PATCH atualiza a promoção do produto (duas rotas/aliases)
app.patch(
  ['/api/produtos/:id/promocao', '/superadmin/api/produtos/:id/promocao'],
  async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!Number.isFinite(id)) return res.status(400).json({ error: 'ID inválido' });

      const { emPromocao, descontoPercent, promoIniciaEm, promoTerminaEm } = req.body || {};
      const data = {};

      if (typeof emPromocao === 'boolean') data.emPromocao = emPromocao;

      if (data.emPromocao === false) {
        data.descontoPercent = null;
        data.promoIniciaEm = null;
        data.promoTerminaEm = null;
      } else if (data.emPromocao === true) {
        if (descontoPercent != null) data.descontoPercent = clampPercent(descontoPercent);
        if (promoIniciaEm !== undefined) data.promoIniciaEm = toDateOrNull(promoIniciaEm);
        if (promoTerminaEm !== undefined) data.promoTerminaEm = toDateOrNull(promoTerminaEm);

        // Corrige ordem invertida, se vier errado
        if (data.promoIniciaEm && data.promoTerminaEm && data.promoIniciaEm > data.promoTerminaEm) {
          const tmp = data.promoIniciaEm;
          data.promoIniciaEm = data.promoTerminaEm;
          data.promoTerminaEm = tmp;
        }
      }

      if (Object.keys(data).length === 0) {
        return res.status(400).json({ error: 'Nada para atualizar' });
      }

      const atualizado = await prisma.produto.update({
        where: { id },
        data,
        select: {
          id: true,
          emPromocao: true,
          descontoPercent: true,
          promoIniciaEm: true,
          promoTerminaEm: true,
        },
      });

      return res.json(atualizado);
    } catch (e) {
      console.error('[PATCH promo]', e);
      return res.status(500).json({ error: 'Erro interno' });
    }
  }
);

/* --- FIM: rotas utilitárias e de promoção -------------------------------- */

/* -------------------------------- Rotas ----------------------------------- */
app.use('/', usuarioRouter);
app.use('/superadmin', superadminRouter);
app.use('/pedidos', pedidosRouter);
app.use('/api', apiRouter);             // ✅ monta APENAS uma vez
app.use('/pass', passRouter);

// ❌ Evita conflito com rotas já tratadas em /routes/api.js
// app.use('/api/site', require('./routes/siteUsuarios'));

// --- INÍCIO: lista de promoções ---
app.get(['/api/promocoes', '/superadmin/api/promocoes'], async (req, res) => {
  try {
    const now = new Date();
    const activeOnly = (req.query.active ?? '1') !== '0';              // ?active=0 para ver futuras/expiradas também
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip  = Math.max(0, parseInt(req.query.skip, 10) || 0);
    const order = String(req.query.order || 'discount');               // discount | recent | id

    const activeWhere = {
      emPromocao: true,
      OR: [
        { AND: [{ promoIniciaEm: null }, { promoTerminaEm: null }] },
        { AND: [{ promoIniciaEm: { lte: now } }, { promoTerminaEm: null }] },
        { AND: [{ promoIniciaEm: null }, { promoTerminaEm: { gte: now } }] },
        { AND: [{ promoIniciaEm: { lte: now } }, { promoTerminaEm: { gte: now } }] },
      ],
    };
    const where = activeOnly ? activeWhere : { emPromocao: true };

    let orderBy = [{ descontoPercent: 'desc' }, { promoIniciaEm: 'desc' }, { id: 'desc' }];
    if (order === 'recent') orderBy = [{ updatedAt: 'desc' }, { id: 'desc' }];
    if (order === 'id')     orderBy = [{ id: 'desc' }];

    const items = await prisma.produto.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      select: {
        id: true, nome: true, imagem: true, valor: true,
        emPromocao: true, descontoPercent: true, promoIniciaEm: true, promoTerminaEm: true,
      },
    });

    const mapped = items.map(p => {
      const valorCentavos = Number(p.valor || 0);
      const pct = Number(p.descontoPercent || 0);
      const precoPromocionalCentavos = Math.max(0, Math.round(valorCentavos * (100 - pct) / 100));
      return {
        id: p.id,
        nome: p.nome,
        imagem: p.imagem,
        valorCentavos,
        emPromocao: !!p.emPromocao,
        descontoPercent: pct || null,
        promoIniciaEm: p.promoIniciaEm,
        promoTerminaEm: p.promoTerminaEm,
        precoPromocionalCentavos,
      };
    });

    res.json({ items: mapped, skip, limit, count: mapped.length });
  } catch (e) {
    console.error('[GET /api/promocoes]', e);
    res.status(500).json({ error: 'Erro interno' });
  }
});
// --- FIM: lista de promoções ---


/* ------------------------------- 404 --------------------------------- */
// Se for API, responde JSON. Senão, renderiza view amigável.
app.use((req, res) => {
  const isApi =
    req.path.startsWith('/api') || req.path.startsWith('/superadmin/api');
  if (isApi) {
    return res.status(404).json({ error: 'Rota não encontrada' });
  }
  res
    .status(404)
    .render('form-servico-erro', { mensagemErro: 'Rota não encontrada' });
});

/* ---------------------------- Error handler -------------------------- */
// JSON para APIs, view para páginas
app.use((err, req, res, next) => {
  const isApi =
    req.path.startsWith('/api') || req.path.startsWith('/superadmin/api');
  const status = err.status || 500;

  if (isApi) {
    const payload = { error: err.message || 'Erro interno' };
    if (req.app.get('env') === 'development') {
      payload.stack = err.stack;
    }
    return res.status(status).json(payload);
  }

  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(status);
  res.render('error');
});

module.exports = app;
