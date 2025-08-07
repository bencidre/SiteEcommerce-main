const express = require('express');
const router = express.Router();
const bodyParser = require('body-parser');
const multer = require('multer');
const superAdm = require('../middlewares/authAdmin');
const axios = require('axios');
const prisma = require('../lib/prisma');

const api = {
  index: async function (req, res, next) {
    try {
      const produtos = await prisma.produto.findMany();
      res.send({ produtos });
    } catch (error) {
      return res.sendStatus(404);
    }
  },

  promo: async (req, res) => {
    try {
      const products = await prisma.favoritoProduto.findMany({
        include: {
          addfavo: true, // ou o nome correto da relação no schema
        },
      });
      res.send({ products });
    } catch (error) {
      return res.sendStatus(404);
    }
  },

  carrinho: async (req, res, next) => {
    try {
      const page = parseInt(req.query.page) || 0;
      const usuario = req.session.usuarioLogado.id;

      const total = await prisma.carrinho.count();
      const orders = await prisma.carrinho.findMany({
        skip: page * 4,
        take: 4,
      });

      if (total >= 0) {
        const totalPages = Math.ceil(total / 4);
        res.render('usuariocomum/admin-usuario-pedido', {
          totalPages,
          orders,
          usuario,
        });
      } else {
        res.render('form-servico-error');
      }
    } catch (error) {
      return res.send(error);
    }
  },

  login: async function (req, res, next) {
    try {
      const usuarios = await prisma.usuarioComum.findMany();
      res.send({ usuarios });
    } catch (error) {
      return res.sendStatus(404);
    }
  },

  cep: async function (req, res, next) {
    try {
      const cep = await axios.get('https://viacep.com.br/ws/01001000/json');
      res.send(cep.data);
    } catch (error) {
      return res.sendStatus(404);
    }
  },
};

module.exports = api;
