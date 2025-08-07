const { UsuarioComum } = require('../../lib/prisma');
const bcrypt = require('bcrypt');

module.exports = {
  admin: async (req, res) => {
    const idUsuario = req.session.usuarioLogado.id;
    const administrador = await UsuarioComum.findUnique({ where: { id: idUsuario } });
    return res.render('usuariocomum/admin-comprador', { usuario: idUsuario, administrador });
  },

  editUsuarioGet: async (req, res) => {
    const usuario = await UsuarioComum.findUnique({ where: { id: req.params.id } });
    return res.render('usuariocomum/edit-usuario', { usuario });
  },

  editUsuarioPost: async (req, res) => {
    const { nome, emailCadastro, senha, cep, endereco, cidade, estado, bairro, numero, cpf, celular } = req.body;
    const senhaCriptografada = bcrypt.hashSync(senha, 4);

    await UsuarioComum.update({
      where: { id: req.params.id },
      data: {
        nome,
        email: emailCadastro,
        senha: senhaCriptografada,
        cep: parseInt(cep),
        endereco,
        cidade,
        estado,
        bairro,
        numero,
        cpf,
        celular,
      },
    });

    return res.redirect('/admin');
  }
};
