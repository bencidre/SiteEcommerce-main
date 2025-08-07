const { Carrinho, Produto, UsuarioComum } = require('../lib/prisma');

const pedidoController = {
	index: async (req, res) => {
		try {
			const pedidos = await Carrinho.findMany();
			return res.render('pedidos', { pedidos });
		} catch (error) {
			console.error(error);
			return res.render('form-servico-erro', { mensagemErro: 'Erro ao buscar pedidos.' });
		}
	},

	adiciona: async (req, res) => {
		const idProduto = parseInt(req.params.idProduto);
		const produto = await Produto.findUnique({ where: { id: idProduto } });

		if (!produto) {
			return res.render('form-servico-erro', { mensagemErro: 'Produto não existe' });
		}

		return res.render('visualizar-produto', { produtos: produto });
	},

	adicionaPost: async (req, res) => {
		const idProduto = parseInt(req.params.idProdutos);
		const idUsuario = req.session.usuarioLogado.id;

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
	},

	refreshQuantaty: async (req, res) => {
		try {
			const { id, produto, quantidade, valor, total, pedidos } = req.body;
			const idUsuario = req.session.usuarioLogado.id;

			const cart = {
				produto: produto.toString(),
				id_produto: parseInt(id),
				quantidade: parseInt(quantidade),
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
	},

	verCarrinho: async (req, res) => {
		try {
			const idUsuario = req.session.usuarioLogado.id;
			const usuario = await UsuarioComum.findUnique({ where: { id: idUsuario } });

			return res.render('carrinho', { usuarios: usuario });
		} catch (error) {
			console.error(error);
			return res.render('carrinho-not');
		}
	},

	pagamento: async (req, res) => {
		return res.render('mercado-pago');
	},

	enviarPedido: async (req, res) => {
		try {
			const { produto, quantidade, id, valor, total, pedidos } = req.body;
			const idUsuario = req.session.usuarioLogado.id;

			if (
				produto.length !== quantidade.length ||
				produto.length !== id.length ||
				produto.length !== valor.length ||
				produto.length !== total.length
			) {
				throw new Error('Arrays do pedido com tamanhos diferentes');
			}

			for (let i = 0; i < produto.length; i++) {
				await Carrinho.create({
					data: {
						produto: produto[i],
						quantidade: parseInt(quantidade[i]),
						valor: parseFloat(valor[i]),
						total: parseFloat(total[i]),
						id_usuario: idUsuario,
						numero_pedido: pedidos,
						id_produto: parseInt(id[i])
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
};

module.exports = pedidoController;
