const { Usuario } = require('../lib/prisma');

const verificaLoginAdm = async function (req, res, next) {
  if (!req.session.estaLogado || !req.session.usuarioLogado) {
    return res.redirect('/superadmin/loginempresa');
  }

  const id = req.session.usuarioLogado.id;

  if (id === 4) {
    return next(); // é o admin autorizado
  }

  // Caso não seja o admin com ID 4
  return res.status(403).send('Acesso negado');
};

module.exports = verificaLoginAdm;
