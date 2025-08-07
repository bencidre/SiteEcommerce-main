const express = require('express');
const router = express.Router();
const verificaLogin = require('../middlewares/authLogin');

// Controllers
const auth = require('../controller/usuario/auth.controller');
const usuario = require('../controller/usuario/usuario.controller');
const produto = require('../controller/usuario/produto.controller');
const pedido = require('../controller/usuario/pedido.controller');
const cep = require('../controller/usuario/cep.controller');
const contato = require('../controller/usuario/contato.controller');
const pesquisa = require('../controller/usuario/pesquisa.controller');

// Rotas públicas
router.get('/', usuario.index);
router.get('/login', auth.login);
router.post('/login', auth.loginPost);
router.get('/logout', auth.logout);
router.get('/cadastro', auth.cadastro);
router.post('/cadastro', auth.cadastroPost);
router.get('/logar', auth.log);

router.get('/contato', contato.contato);
router.get('/newpass', auth.forgetPassword);

router.get('/produtos', produto.todos);
router.get('/produtos/:idProduto', produto.porId);

router.get('/procura', pesquisa.simples);
router.get('/procura/:nome', pesquisa.comParametro);

router.get('/cep', cep.get);
router.post('/cep', cep.post);

// Rotas protegidas
router.get('/cadastro/edit/:id', usuario.editUsuarioGet);
router.post('/cadastro/edit/:id', usuario.editUsuarioPost);
router.get('/order/:order', verificaLogin, pedido.viewOrder);
router.get('/admin', verificaLogin, usuario.admin);

module.exports = router;
