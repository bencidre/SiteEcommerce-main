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

/* -------------------------------- Rotas ------------------------------ */
app.use('/', usuarioRouter);
app.use('/superadmin', superadminRouter);
app.use('/pedidos', pedidosRouter);
app.use('/api', apiRouter);             // ✅ monta APENAS uma vez
app.use('/pass', passRouter);

// ❌ Evita conflito com rotas já tratadas em /routes/api.js
// app.use('/api/site', require('./routes/siteUsuarios'));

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
