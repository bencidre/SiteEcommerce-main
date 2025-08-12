// controller/usuario/usuario.controller.js
const { prisma } = require('../../lib/prisma'); // <- use o client
const bcrypt = require('bcrypt');

module.exports = {
  // HOME
  index: async (req, res) => {
    try {
      const [produtos, categoria] = await Promise.all([
        prisma.produto.findMany({
          include: { categoria: true },
          orderBy: { createdAt: 'desc' },
        }).catch(() => []),
        prisma.categoria.findMany({
          orderBy: { nome: 'asc' },
        }).catch(() => []),
      ]);

      return res.render('index', {
        produtos: Array.isArray(produtos) ? produtos : [],
        categoria: Array.isArray(categoria) ? categoria : [],
      });
    } catch (err) {
      console.error('[usuario.index]', err);
      return res.status(500).render('index', { produtos: [], categoria: [] });
    }
  },
  // DASH ADMIN (usuário comum logado)
  admin: async (req, res, next) => {
    try {
      const idUsuario =
        req.session?.usuarioLogado?.id ||
        req.session?.usuario?.id ||
        null;

      const administrador = idUsuario
        ? await prisma.usuarioComum.findUnique({ where: { id: idUsuario } })
        : null;

      return res.render('usuariocomum/admin-comprador', {
        usuario: idUsuario,
        administrador
      });
    } catch (err) {
      console.error('[usuario.admin]', err);
      return next(err);
    }
  },

  editUsuarioGet: async (req, res, next) => {
    try {
      const usuario = await prisma.usuarioComum.findUnique({
        where: { id: req.params.id }
      });
      if (!usuario) {
        return res.status(404).render('form-servico-erro', { mensagemErro: 'Usuário não encontrado.' });
      }
      return res.render('usuariocomum/edit-usuario', { usuario });
    } catch (err) {
      console.error('[usuario.editUsuarioGet]', err);
      return next(err);
    }
  },

  editUsuarioPost: async (req, res) => {
    try {
      const {
        nome,
        emailCadastro,
        senha,
        cep,
        endereco,
        cidade,
        estado,
        bairro,
        numero,
        cpf,
        celular
      } = req.body;

      const cepInt = Number.isNaN(parseInt(cep, 10)) ? null : parseInt(cep, 10);

      const data = {
        nome,
        email: emailCadastro,
        cep: cepInt,
        endereco,
        cidade,
        estado,
        bairro,
        numero,
        cpf,
        celular
      };

      if (senha && senha.trim()) {
        data.senha = bcrypt.hashSync(senha, 4);
      }

      await prisma.usuarioComum.update({
        where: { id: req.params.id },
        data
      });

      return res.redirect('/admin');
    } catch (err) {
      console.error('[usuario.editUsuarioPost]', err);
      return res
        .status(500)
        .render('form-servico-erro', { mensagemErro: 'Erro ao atualizar usuário.' });
    }
  }
};
