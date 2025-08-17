// routes/api.js
const express = require('express');
const router = express.Router();

const api = require('../controller/apiController');

router.get('/produtos', api.index);   // GET /api/produtos
router.get('/promo', api.promo);      // GET /api/promo
router.get('/carrinho', api.carrinho);
router.get('/login', api.login);
router.get('/cep', api.cep);

// 🔴 IMPORTANTE: exporte o router diretamente!
module.exports = router;
