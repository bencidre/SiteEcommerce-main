// controller/PedidoController.js
const { Carrinho, Produto, UsuarioComum } = require('../lib/prisma');

class PedidoController {
  async index(req, res) {
    try {
      const pedidos = await Carrinho.findMany();
      return res.render('pedidos', { pedidos });
    } catch (error) {
      console.error(error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao buscar pedidos.' });
    }
  }

  async adiciona(req, res) {
    const idProduto = parseInt(req.params.idProduto, 10);
    const produto = await Produto.findUnique({ where: { id: idProduto } });

    if (!produto) {
      return res.render('form-servico-erro', { mensagemErro: 'Produto não existe' });
    }

    return res.render('visualizar-produto', { produtos: produto });
  }

  async adicionaPost(req, res) {
    const idProduto = parseInt(req.params.idProdutos, 10);
    const idUsuario = req.session?.usuarioLogado?.id;

    try {
      await Carrinho.create({
        data: {
          id_produto: idProduto,
          id_usuario: idUsuario
        }
      });
      return res.redirect('/pedidos/vercarrinho');
    } catch (error) {
      console.error(error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao criar carrinho' });
    }
  }

  async refreshQuantaty(req, res) {
    try {
      const { id, produto, quantidade, valor, total, pedidos } = req.body;
      const idUsuario = req.session?.usuarioLogado?.id;

      const cart = {
        produto: String(produto),
        id_produto: parseInt(id, 10),
        quantidade: parseInt(quantidade, 10),
        valor: parseFloat(valor),
        total: parseFloat(total),
        id_usuario: idUsuario,
        numero_pedido: pedidos
      };

      const createdCart = await Carrinho.create({ data: cart });
      if (createdCart) console.log(createdCart, 'criou');
      else console.log('erro');

      return res.redirect('/pedidos/vercarrinho');
    } catch (error) {
      console.error(error);
      return res.render('form-servico-erro', {
        mensagemErro: 'Erro ao criar pedido, tente novamente ou entre em contato conosco'
      });
    }
  }

  async verCarrinho(req, res) {
    try {
      const idUsuario = req.session?.usuarioLogado?.id;
      const usuario = await UsuarioComum.findUnique({ where: { id: idUsuario } });

      return res.render('carrinho', { usuarios: usuario });
    } catch (error) {
      console.error(error);
      return res.render('carrinho-not');
    }
  }

  pagamento(_req, res) {
    return res.render('mercado-pago');
  }

  async enviarPedido(req, res) {
    try {
      const { produto, quantidade, id, valor, total, pedidos } = req.body;
      const idUsuario = req.session?.usuarioLogado?.id;

      const sameLength =
        produto.length === quantidade.length &&
        produto.length === id.length &&
        produto.length === valor.length &&
        produto.length === total.length;

      if (!sameLength) {
        throw new Error('Arrays do pedido com tamanhos diferentes');
      }

      for (let i = 0; i < produto.length; i++) {
        await Carrinho.create({
          data: {
            produto: produto[i],
            quantidade: parseInt(quantidade[i], 10),
            valor: parseFloat(valor[i]),
            total: parseFloat(total[i]),
            id_usuario: idUsuario,
            numero_pedido: pedidos,
            id_produto: parseInt(id[i], 10)
          }
        });
      }

      return res.redirect('/pedidos/vercarrinho');
    } catch (error) {
      console.error(error);
      return res.render('form-servico-erro', {
        mensagemErro: 'Erro ao criar pedido, tente novamente ou entre em contato conosco'
      });
    }
  }
}

// Exporte uma instância (mais simples de usar nas rotas)
module.exports = new PedidoController();

// Se preferir exportar a classe para instanciar no router:
// module.exports = PedidoController;
