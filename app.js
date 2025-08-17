// app.js
require('dotenv').config();
const apiRouter = require('./routes/api'); // 👈 puxe o router, não o controller
const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const session = require('express-session');
const passport = require('passport');
const flash = require('express-flash');
const cors = require('cors');

const app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Middlewares base
app.use(logger('dev'));
app.use(cors());

// Body parsers (dispensa body-parser separado)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookies e sessão
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || '1212',
  resave: false,
  saveUninitialized: false,
}));

// Flash e Passport
app.use(flash());
app.use(passport.initialize());
app.use(passport.session());

// Arquivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Deixa info de login acessível nas views
app.use(function adicionaUserNoRender(req, res, next) {
  res.locals.estaLogado   = req.session.estaLogado;
  res.locals.usuarioLogado = req.session.usuarioLogado;
  next();
});

// Defaults seguros para views que esperam arrays
app.use((req, res, next) => {
  if (typeof res.locals.categoria === 'undefined') res.locals.categoria = [];
  if (typeof res.locals.produtos  === 'undefined') res.locals.produtos  = [];
  next();
});

// Rotas
app.use('/', require('./routes/usuario'));
app.use('/superadmin', require('./routes/superadmin'));
app.use('/pedidos', require('./routes/pedidos'));
app.use('/api', apiRouter); // 👈 passa o router aqui
app.use('/api', require('./routes/api'));
app.use('/pass', require('./routes/pass'));

// 404 (mais amigável; se preferir o createError, pode voltar)
app.use((req, res) => {
  res.status(404).render('form-servico-erro', { mensagemErro: 'Rota não encontrada' });
});

// Error handler
app.use(function(err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error   = req.app.get('env') === 'development' ? err : {};

  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
