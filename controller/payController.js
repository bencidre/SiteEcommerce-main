// controller/MercadoPagoController.js
const { MercadoPagoConfig, Preference } = require('mercadopago');
const { Carrinho } = require('../lib/prisma');

class MercadoPagoController {
  constructor() {
    this.mp = new MercadoPagoConfig({
      accessToken: process.env.MP_ACCESS_TOKEN // coloque no .env
    });
    this.preferenceClient = new Preference(this.mp);
  }

  // GET /pedidos/teste
  async teste(req, res) {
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
      console.error(error);
      return res.status(500).send({ error: 'Erro ao filtrar carrinhos', detail: String(error) });
    }
  }

  // POST /pedidos/create-prefer
  async createPrefer(req, res) {
    try {
      const body = req.body; // [{ description, price, quantity, pedido }, ...]
      const numeroPedido = body?.[0]?.pedido;

      const preference = {
        items: body.map(e => ({
          title: e.description,
          unit_price: Number(e.price),
          quantity: Number(e.quantity),
        })),
        back_urls: {
          success: '/pedidos/feedback',
          failure: '/pedidos/feedback',
          pending: '/pedidos/feedback',
        },
        auto_return: 'approved',
      };

      const response = await this.preferenceClient.create({ body: preference });
      const idPagamento = response.id;

      await Carrinho.updateMany({
        where: { numero_pedido: numeroPedido },
        data: { id_pagamento: idPagamento },
      });

      return res.send({ id: idPagamento });
    } catch (error) {
      console.error('Erro ao criar preferência:', error);
      return res.status(500).json({ error: 'Erro ao criar preferência' });
    }
  }

  // GET /pedidos/feedback
  async feedback(req, res) {
    try {
      const {
        preference_id: pagamentoId,
        payment_id: payId,
        status,
        merchant_order_id: merchant,
      } = req.query;

      await Carrinho.updateMany({
        where: { id_pagamento: pagamentoId },
        data: {
          status: String(status),
          payment: payId ? Number(payId) : null,
          merchantOrder: merchant ? Number(merchant) : null,
        },
      });

      return res.render('usuariocomum/dados-pagamento', {
        pagamentoId,
        payId,
        statusP: status,
        merchant
      });
    } catch (error) {
      console.error('Erro ao atualizar carrinho após feedback:', error);
      return res.status(500).render('form-servico-erro', { mensagemErro: 'Erro ao processar retorno de pagamento.' });
    }
  }
}

module.exports = new MercadoPagoController();
