const { MercadoPagoConfig, Preference } = require('mercadopago');
const { Carrinho } = require('../lib/prisma');

const mercadopago = new MercadoPagoConfig({
  accessToken: 'TEST-8218594776835434-091003-3eab1f89cb25fb2fb5ec4eb39b8159da-258177562'
});

const creaOrder = {
  // Endpoint de teste para ver os pedidos filtrados
  teste: async (req, res) => {
    try {
      const usuario = req.session.usuarioLogado.id;
      const carrinhos = await Carrinho.findMany({
        where: { id_usuario: usuario }
      });

      const pFilter = carrinhos.filter((item, index, self) =>
        item.numero_pedido === '0aCv9lPHyWadppNR7jAK' &&
        self.findIndex(i => i.id === item.id) === index
      );

      return res.send(pFilter);
    } catch (error) {
      res.status(500).send({ error: 'Erro ao filtrar carrinhos', detail: error });
    }
  },

  // Cria a preferência no Mercado Pago
  createPrefer: async (req, res) => {
    const body = req.body;

    const preference = {
      items: body.map((e) => ({
        title: e.description,
        unit_price: Number(e.price),
        quantity: Number(e.quantity)
      })),
      back_urls: {
        success: '/pedidos/feedback',
        failure: '/pedidos/feedback',
        pending: '/pedidos/feedback'
      },
      auto_return: 'approved'
    };

    const numeroPedido = body[0]?.pedido;

    const preferenceClient = new Preference(mercadopago);

    try {
      const response = await preferenceClient.create({ body: preference });
      const idPagamento = response.id;

      // Atualiza todos os carrinhos com o número do pedido informado
      await Carrinho.updateMany({
        where: { numero_pedido: numeroPedido },
        data: { id_pagamento: idPagamento }
      });

      res.send({ id: idPagamento });
    } catch (error) {
      console.error('Erro ao criar preferência:', error);
      res.status(500).json({ error: 'Erro ao criar preferência' });
    }
  },

  // Recebe o feedback após o pagamento
  feedback: async (req, res) => {
    const { preference_id: pagamentoId, payment_id: payId, status, merchant_order_id: merchant } = req.query;

    const obj = {
      pagamentoId,
      payId,
      statusP: status,
      merchant
    };

    try {
      await Carrinho.updateMany({
        where: { id_pagamento: pagamentoId },
        data: {
          status: status,
          payment: payId,
          MerchantOrd: merchant
        }
      });

      res.render('usuariocomum/dados-pagamento', obj);
    } catch (error) {
      console.error('Erro ao atualizar carrinho após feedback:', error);
      res.status(500).render('form-servico-erro', { mensagemErro: 'Erro ao processar retorno de pagamento.' });
    }
  }
};

module.exports = creaOrder;
