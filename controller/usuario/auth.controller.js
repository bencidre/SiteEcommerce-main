const { UsuarioComum } = require('../../lib/prisma');
const bcrypt = require('bcrypt');

module.exports = {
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

  cadastro: (req, res) => res.render('usuariocomum/form-usuario-comum'),

  cadastroPost: async (req, res) => {
    try {
      const { nome, senha, cep, endereco, cidade, estado, bairro, numero, email } = req.body;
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

      res.render('cadastroSucesso');
    } catch (erro) {
      console.error('Erro no cadastroPost:', erro);
      return res.status(500).send('Erro interno no servidor');
    }
  }
};
