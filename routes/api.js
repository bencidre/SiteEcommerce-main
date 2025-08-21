const express = require('express');
const router = express.Router();

const api = require('../controller/apiController');

// Produtos
router.get('/produtos', api.index);       // GET /api/produtos
router.get('/produtos/:id', api.show);   // GET /api/produtos/:id

// Promo
router.get('/promo', api.promo);         // GET /api/promo

// Carrinho
router.get('/carrinho', api.carrinho);   // GET /api/carrinho

// Usuários
router.get('/login', api.login);         // GET /api/login

// CEP
router.get('/cep', api.cep);             // GET /api/cep

// ✅ Categorias
router.get('/categorias', api.listCategorias);      // GET /api/categorias
router.get('/categorias/:id', api.getCategoria);    // GET /api/categorias/:id

module.exports = router;
