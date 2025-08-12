// controller/passControl.js
const prisma = require('../lib/prisma');
const crypto = require('crypto');
const mailer = require('../middlewares/email');
const bcrypt = require('bcrypt');

async function reset(req, res) {
  res.render('fortePass');
}

async function resetPost(req, res) {
  const { email, token, senha } = req.body;
  try {
    const usuario = await prisma.usuarioComum.findUnique({ where: { email } });
    const senhaB = bcrypt.hashSync(senha, 4);

    if (!usuario) {
      return res.render('form-servico-erro', { mensagemErro: 'Erro de validação de usuário' });
    }
    if (!token || usuario.token !== token) {
      return res.render('form-servico-erro', { mensagemErro: 'Erro de validação no token' });
    }

    await prisma.usuarioComum.update({
      where: { email },
      data: { senha: senhaB, token: null },
    });

    return res.send('Usuário atualizado com sucesso!');
  } catch (error) {
    return res.render('form-servico-erro', { mensagemErro: 'Erro de validação de usuário' });
  }
}

function enviado(req, res) {
  res.render('enviado');
}

function forget(req, res) {
  res.render('forget');
}

async function send(req, res) {
  const { email } = req.body;

  try {
    const usuario = await prisma.usuarioComum.findUnique({ where: { email } });
    if (!usuario) {
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao enviar mensagem' });
    }

    const token = crypto.randomBytes(20).toString('hex');

    await mailer.sendMail({
      to: email,
      from: 'andrecidre@hotmail.com',
      html: `<body>
        <strong>Olá, abaixo você irá visualizar o token:</strong><br>
        <strong><span>Número: ${token}</span></strong>
      </body>`,
    });

    await prisma.usuarioComum.update({
      where: { email },
      data: { token },
    });

    res.redirect('/pass/resetpass');
  } catch (error) {
    console.error(error);
    res.render('form-servico-erro', { mensagemErro: 'Erro ao enviar mensagem' });
  }
}

module.exports = { reset, resetPost, enviado, forget, send };
