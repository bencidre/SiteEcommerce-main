const express = require('express');
const router = express.Router();

// Importações de modelos e controller
const { Usuario, Produto, UsuarioComum } = require('../lib/prisma');
const api = require('../controller/apiController');

// Middleware de autenticação
const verificaLogin = require('../middlewares/authLogin');

// Rotas públicas
router.get('/produtos', api.index);          // Lista de produtos
router.get('/cep', api.cep);                 // Busca por CEP
router.get('/login', api.login);             // Tela ou dados de login
router.get('/promo', api.promo);             // Promoções (talvez listagem)

// Rotas protegidas (requer login)
router.get('/carrinho', verificaLogin, api.carrinho); // Carrinho de compras

// Exportação das rotas
module.exports = router;
