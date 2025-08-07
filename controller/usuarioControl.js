const { 
  Usuario, 
  UsuarioComum, 
  Carrinho, 
  Produto, 
  Categoria, 
  FavoritoProduto, 
  ProdutoFavoritoUsuario 
} = require('../lib/prisma');

const axios = require('axios');
const bcrypt = require('bcrypt');

const usuario = {
  admin: async (req, res) => {
    const idUsuario = req.session.usuarioLogado.id;
    const obj = {
      usuario: idUsuario,
      administrador: await UsuarioComum.findUnique({ where: { id: idUsuario } }),
    };
    return res.render('usuariocomum/admin-comprador', obj);
  },

  viewOrder: async (req, res) => {
    try {
      const numeroPedido = req.params.order;
      const usuario = req.session.usuarioLogado.id;
      const order = await Carrinho.findFirst({
        where: { numero_pedido: numeroPedido },
      });

      return res.render('usuariocomum/visualizar-pedido', { order, usuario });
    } catch (error) {
      res.send(error);
    }
  },

  log: (req, res) => res.render('logar'),

  editUsuarioGet: async (req, res) => {
    const usuarioId = req.params.id;
    const usuario = await UsuarioComum.findUnique({ where: { id: usuarioId } });
    return res.render('usuariocomum/edit-usuario', { usuario });
  },

  editUsuarioPost: async (req, res) => {
    const usuarioId = req.params.id;
    const {
      nome, emailCadastro, senha, cep, endereco, cidade,
      estado, bairro, numero, cpf, celular,
    } = req.body;
    const senhaCriptografada = bcrypt.hashSync(senha, 4);

    await UsuarioComum.update({
      where: { id: usuarioId },
      data: {
        nome,
        email: emailCadastro,
        cep: parseInt(cep),
        endereco,
        cidade,
        estado,
        bairro,
        numero,
        cpf,
        celular,
        senha: senhaCriptografada,
      },
    });

    return res.redirect('/admin');
  },

  index: async function (req, res) {
    const produtos = await Produto.findMany();
    const categoria = await Categoria.findMany();
    return res.render('index', { produtos, categoria });
  },

  procura: async function (req, res) {
    const produtos = await Produto.findMany();
    return res.render('pesquisa', { produtos });
  },

  procuraParam: async function (req, res) {
    const nomeBusca = req.params.nome?.toUpperCase() || '';
    const produtos = await Produto.findMany();
    const mProduct = produtos.filter(p => 
      p.nome.toUpperCase().includes(nomeBusca)
    );

    return res.render('pesquisa-id', { nome: nomeBusca, mProduct });
  },

  forgetPassword: (req, res) => res.render('fortePass'),

  login: (req, res) => res.render('login', { error: false }),

  loginPost: async (req, res) => {
    const { email, senha } = req.body;

    try {
      if (email && senha) {
        const usuarioLogin = await UsuarioComum.findUnique({ where: { email } });

        if (usuarioLogin && bcrypt.compareSync(senha, usuarioLogin.senha)) {
          req.session.estaLogado = true;
          req.session.usuarioLogado = usuarioLogin;
          return res.redirect('/');
        }
      }

      return res.render('login', { error: true });

    } catch (erro) {
      return res.render('form-servico-erro', {
        mensagemErro: 'Erro ao efetuar login',
      });
    }
  },

  logout: (req, res) => {
    req.session.destroy();
    return res.redirect('/');
  },

  contato: async (req, res) => {
    try {
      const idUsuario = req.session.usuarioLogado.id;
      const usuario = await UsuarioComum.findUnique({ where: { id: idUsuario } });
      return res.render('envio', { usuario });
    } catch (error) {
      return res.render('envio');
    }
  },

  produtoUsuario: async (req, res) => {
    const produtos = await Produto.findMany();
    const categoria = await Categoria.findMany();
    return res.render('produtos', { produtos, categoria });
  },

  produtoUsuarioId: async (req, res) => {
    const idProduto = req.params.idProduto;
    const produto = await Produto.findUnique({ where: { id: idProduto } });
    return res.render('visualizar-produto', { produtos: produto });
  },

  cadastro: (req, res) => res.render('usuariocomum/form-usuario-comum'),

  cadastroPost: async (req, res) => {
    try {
      const email = req.body.email;
      const {
        nome, senha, cep, endereco, cidade, estado, bairro, numero
      } = req.body;

      const senhaCriptografada = bcrypt.hashSync(senha, 4);

      const jaExiste = await UsuarioComum.findFirst({ where: { email } });
      if (jaExiste) {
        return res.render('form-servico-erro', {
          mensagemErro: 'Email já cadastrado',
        });
      }

      await UsuarioComum.create({
        data: {
          nome,
          email,
          senha: senhaCriptografada,
          cep: parseInt(cep),
          endereco,
          cidade,
          estado,
          bairro,
          numero,
        },
      });

      //return res.redirect('/login');
      res.render("cadastroSucesso");

    } catch (erro) {
      console.error('Erro no cadastroPost:', erro);
      return res.status(500).send('Erro interno no servidor');
    }
  },

  cep: (req, res) => res.render('cep'),

  cepPost: async (req, res) => {
    const response = await axios.get(`https://viacep.com.br/ws/${req.body.cep}/json`);
    return res.render('dados-cep', response.data);
  },

  favoritos: async (req, res) => {
    const idUsuario = req.session.usuarioLogado.id;
    const favoritos = await ProdutoFavoritoUsuario.findMany({
      where: { usuario_id: idUsuario },
      include: { produto: true }
    });

    const produtos = favoritos.map(fav => fav.produto);

    return res.render('favoritos', {
      favoritos: produtos,
      usuario: idUsuario,
    });
  },

  favoritoId: async (req, res) => {
    const idProduto = req.params.idProdutos;
    const idUsuario = req.session.usuarioLogado.id;

    try {
      await ProdutoFavoritoUsuario.create({
        data: {
          produto_id: idProduto,
          usuario_id: idUsuario,
        },
      });
    } catch (error) {
      console.log(error);
    }

    return res.redirect('/admin/favoritos');
  },

  removeIdFavorito: async (req, res) => {
    const idProduto = req.params.idProdutos;
    const idUsuario = req.session.usuarioLogado.id;

    await ProdutoFavoritoUsuario.deleteMany({
      where: {
        produto_id: idProduto,
        usuario_id: idUsuario,
      },
    });

    return res.redirect('/admin/favoritos');
  },
};

module.exports = usuario;
