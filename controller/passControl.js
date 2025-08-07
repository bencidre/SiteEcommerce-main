const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const crypto = require('crypto');
const mailer = require('../middlewares/email');
const bcrypt = require('bcrypt');

const passwordNew = {
  reset: function (req, res) {
    res.render('fortePass');
  },

  resetPost: async function (req, res) {
    const { email, token, senha } = req.body;

    try {
      const usuario = await prisma.usuarioComum.findUnique({
        where: { email },
      });

      const senhaB = bcrypt.hashSync(senha, 4);

      if (usuario) {
        if (!token || usuario.token !== token) {
          return res.render('form-servico-erro', { mensagemErro: 'Erro de validação no token' });
        }

        await prisma.usuarioComum.update({
          where: { email },
          data: { senha: senhaB, token: null },
        });

        return res.send('Usuário criado com sucesso!');
      } else {
        return res.render('form-servico-erro', { mensagemErro: 'Erro de validação de usuário' });
      }
    } catch (error) {
      return res.render('form-servico-erro', { mensagemErro: 'Erro de validação de usuário' });
    }
  },

  enviado: function (req, res) {
    res.render('enviado');
  },

  forget: (req, res) => {
    res.render('forget');
  },

  forgetPost: (req, res) => {
    const { email } = req.body;
    console.log(email);
    res.render('emailSend', email);
  },

  send: async (req, res) => {
    const { email } = req.body;

    try {
      const usuario = await prisma.usuarioComum.findUnique({
        where: { email },
      });

      if (!usuario) {
        return res.render('form-servico-erro', { mensagemErro: 'Erro ao enviar mensagem' });
      }

      const token = crypto.randomBytes(20).toString('hex');

      await mailer.sendMail({
        to: email,
        from: 'andrecidre@hotmail.com',
        html: `
          <body>
            <strong>Olá, abaixo você irá visualizar o token:</strong><br>
            <strong><span>Número: ${token}</span></strong>
          </body>
        `,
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
  },
};

module.exports = passwordNew;
