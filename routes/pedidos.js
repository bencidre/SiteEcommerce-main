// routes/pedidos.js
const express = require('express');
const router = express.Router();

const pedidos = require('../controller/pedidoController');
const creaOrder = require('../controller/payController');
const verificaLogin = require('../middlewares/auth/requireAuth');

// Lista de pedidos (pode ser pública, ajuste se quiser)
router.get('/', pedidos.index);

// Visualizar produto para adicionar ao carrinho
router.get('/adiciona/:idProduto', pedidos.adiciona);

// Adicionar item ao carrinho (POST)
router.post('/adiciona/:idProduto/post', verificaLogin, pedidos.adicionaPost);

// Ver carrinho do usuário
router.get('/vercarrinho', verificaLogin, pedidos.verCarrinho);

// Enviar pedido (criar registros no carrinho / finalizar)
router.post('/detalhes-pedido', verificaLogin, pedidos.enviarPedido);

// Atualizar quantidade/itens no carrinho
router.post('/update', verificaLogin, pedidos.refreshQuantaty);

// Pagamento / Mercado Pago
router.get('/pay', verificaLogin, creaOrder.teste); // só se for retornar dados do usuário
router.post('/create_preference', verificaLogin, creaOrder.createPrefer);

// Callback do MP (normalmente público porque o MP chama)
router.get('/feedback', creaOrder.feedback);

module.exports = router;
