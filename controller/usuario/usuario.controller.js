// controller/usuario/usuario.controller.js
const prisma = require('../../lib/prisma'); // ✅ importa o singleton diretamente
const bcrypt = require('bcryptjs');         // ✅ padroniza para bcryptjs (igual ao restante do projeto)

module.exports = {
  /* ------------------------------- HOME -------------------------------- */
  async index(req, res) {
    try {
      const [produtos, categorias] = await Promise.all([
        prisma.produto.findMany({
          include: { categoria: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.categoria.findMany({
          orderBy: { nome: 'asc' },
        }),
      ]);

      return res.render('index', {
        produtos: Array.isArray(produtos) ? produtos : [],
        categoria: Array.isArray(categorias) ? categorias : [],
      });
    } catch (err) {
      console.error('[usuario.index]', err);
      // Evita quebrar a home: renderiza com arrays vazios
      return res.status(500).render('index', { produtos: [], categoria: [] });
    }
  },

  /* --------------------- DASH ADMIN (usuário comum logado) -------------- */
  async admin(req, res, next) {
    try {
      const idUsuario =
        req.session?.siteUser?.id ||
        req.session?.usuarioLogado?.id ||
        req.session?.usuario?.id ||
        null;

      const administrador = idUsuario
        ? await prisma.usuarioComum.findUnique({ where: { id: idUsuario } })
        : null;

      return res.render('usuariocomum/admin-comprador', {
        usuario: idUsuario,
        administrador,
      });
    } catch (err) {
      console.error('[usuario.admin]', err);
      return next(err);
    }
  },

  /* ------------------------- FORM EDITAR (GET) -------------------------- */
  async editUsuarioGet(req, res, next) {
    try {
      const { id } = req.params;
      const usuario = await prisma.usuarioComum.findUnique({ where: { id } });

      if (!usuario) {
        return res
          .status(404)
          .render('form-servico-erro', { mensagemErro: 'Usuário não encontrado.' });
      }

      return res.render('usuariocomum/edit-usuario', { usuario });
    } catch (err) {
      console.error('[usuario.editUsuarioGet]', err);
      return next(err);
    }
  },

  /* ------------------------- FORM EDITAR (POST) ------------------------- */
  async editUsuarioPost(req, res) {
    try {
      const { id } = req.params;

      const {
        nome,
        emailCadastro, // se o seu form usa "email", troque para: const emailCadastro = req.body.email
        senha,
        cep,
        endereco,
        cidade,
        estado,
        bairro,
        numero,
        cpf,
        celular,
      } = req.body || {};

      // CEP pode vir com máscara; pega só dígitos e tenta converter
      const cepDigits = String(cep || '').replace(/\D/g, '');
      const cepInt = cepDigits.length ? Number(cepDigits) : null;

      const data = {
        ...(nome !== undefined ? { nome: String(nome) } : {}),
        ...(emailCadastro !== undefined ? { email: String(emailCadastro) } : {}),
        ...(cep !== undefined ? { cep: Number.isFinite(cepInt) ? cepInt : null } : {}),
        ...(endereco !== undefined ? { endereco: String(endereco) } : {}),
        ...(cidade !== undefined ? { cidade: String(cidade) } : {}),
        ...(estado !== undefined ? { estado: String(estado) } : {}),
        ...(bairro !== undefined ? { bairro: String(bairro) } : {}),
        ...(numero !== undefined ? { numero: String(numero) } : {}),
        ...(cpf !== undefined ? { cpf: String(cpf) } : {}),
        ...(celular !== undefined ? { celular: String(celular) } : {}),
      };

      // Senha é opcional; atualiza somente se vier preenchida
      if (senha && String(senha).trim()) {
        data.senha = await bcrypt.hash(String(senha), 10);
      }

      await prisma.usuarioComum.update({
        where: { id },
        data,
      });

      return res.redirect('/admin');
    } catch (err) {
      console.error('[usuario.editUsuarioPost]', err);
      return res
        .status(500)
        .render('form-servico-erro', { mensagemErro: 'Erro ao atualizar usuário.' });
    }
  },
};
