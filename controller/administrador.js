const bcrypt = require('bcrypt');

class SuperAdminController {
  constructor({ prisma, axios }) {
    this.prisma = prisma;
    this.axios = axios;
  }

  // ============================
  // AUTH / DASHBOARD
  // ============================
  // GET /superadmin/loginempresa
  loginEmpresa(req, res) {
    if (req.query.fail) {
      return res.render('form-servico-erro', { mensagemErro: 'erro no login' });
    }
    return res.render('login-empresa');
  }

  // POST /superadmin/loginempresa
  async loginEmpresaPost(req, res) {
    try {
      const { email, senha } = req.body;

      // Admin vem do model Usuario
      let user = null;
      try {
        user = await this.prisma.usuario.findUnique({ where: { email } });
      } catch {
        user = await this.prisma.usuario.findFirst({ where: { email } });
      }
      if (!user) {
        return res.render('form-servico-erro', { mensagemErro: 'Usuário não encontrado' });
      }

      const ok = await bcrypt.compare(senha, user.senha || '');
      if (!ok) {
        return res.render('form-servico-erro', { mensagemErro: 'Senha inválida' });
      }

      // Seta sessão no formato esperado pelo requireAdmin
      req.session.estaLogado = true;
      req.session.usuarioLogado = {
        id: user.id,
        email: user.email,
        superusuario: user.superusuario || 'ADMIN',
        role: (user.superusuario || 'ADMIN').toUpperCase(),
        nome: user.nome || 'Admin',
      };

      const destino = req.session.returnTo || '/superadmin/admin';
      delete req.session.returnTo;
      return res.redirect(destino);
    } catch (error) {
      console.error('[superadmin.loginEmpresaPost]', error);
      return res.render('form-servico-erro', { mensagemErro: 'erro ao tentar login' });
    }
  }

  // GET /superadmin/admin
  async administrador(req, res) {
    try {
      const logado = req.session?.usuarioLogado?.id;
      const administrador = logado
        ? await this.prisma.usuario.findUnique({ where: { id: logado } })
        : null;

      return res.render('produtos/admin', { administrador });
    } catch (error) {
      console.error('[superadmin.administrador]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Houve algum erro' });
    }
  }

  // ============================
  // PRODUTOS
  // ============================
  // GET /superadmin/produtos
  async produtosAdmin(req, res) {
    try {
      const usuarioId = req.session.usuarioLogado.id;

      const calca = await this.prisma.produto.findMany({
        orderBy: { createdAt: 'desc' },
      });

      const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });

      // Mantém 'calca' por compatibilidade da view; também passo 'produtos'
      return res.render('produtos/admin-produtos', { calca, produtos: calca, usuario });
    } catch (error) {
      console.error('[superadmin.produtosAdmin]', error);
      return res.render('produtos/admin-produtos');
    }
  }

  // GET /superadmin/produtos/criar
  async criarProdutosAdmin(req, res, next) {
    try {
      const usuarioId = req.session?.usuarioLogado?.id;
      const [categorias, usuario] = await Promise.all([
        this.prisma.categoria.findMany({ orderBy: { nome: 'asc' } }),
        usuarioId ? this.prisma.usuario.findUnique({ where: { id: usuarioId } }) : null,
      ]);

      // Use esta view para o form (ajuste se usa outra)
      return res.render('superadmin/produtos/criar', { categorias, usuario });
    } catch (e) { console.error('[criarProdutosAdmin]', e); next(e); }
  }

  // POST /superadmin/produtos/criar
  async criarProdutoAdminPost(req, res, next) {
    try {
      const { nome, descricao, valor, quantidade, categoria_id, usuario_id } = req.body;

      // multer salva em public/uploads/<filename> → URL pública: /uploads/<filename>
      const imagem = req.file ? `/uploads/${req.file.filename}` : null;

      await this.prisma.produto.create({
        data: {
          nome,
          descricao,
          imagem,
          valor: valor ? Number.parseInt(valor, 10) : 0,
          quantidade: quantidade ? Number.parseInt(quantidade, 10) : 0,
          categoria_id: categoria_id ? Number.parseInt(categoria_id, 10) : null,
          usuario_id: usuario_id || null,
        },
      });

      req.flash?.('success', 'Produto criado com sucesso!');
      return res.redirect('/superadmin/produtos');
    } catch (e) {
      console.error('[criarProdutoAdminPost]', e);
      req.flash?.('error', 'Erro ao criar produto.');
      return res.redirect('/superadmin/produtos/criar');
    }
  }

  // GET /superadmin/produtos/:idProduto
  async verProuto(req, res) {
    try {
      const idProduto = Number(req.params.idProduto);
      const usuarioId = req.session.usuarioLogado.id;

      const produto = await this.prisma.produto.findUnique({
        where: { id: idProduto },
        include: { categoria: true },
      });
      if (!produto) {
        return res.render('erro-validacao', { mensagemErro: 'Produto não existe' });
      }

      const categorias = await this.prisma.categoria.findMany();
      const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });

      return res.render('produtos/visualizar-produto-admin', { produto, categorias, usuario });
    } catch (error) {
      console.error('[superadmin.verProuto]', error);
      return res.render('erro-validacao', { mensagemErro: 'Erro ao carregar produto' });
    }
  }

  // GET /superadmin/produtos/:idProduto/edit
  async produtoEditId(req, res) {
    try {
      const idProduto = Number(req.params.idProduto);
      const usuarioId = req.session.usuarioLogado.id;

      const produto = await this.prisma.produto.findUnique({
        where: { id: idProduto },
        include: { categoria: true },
      });
      if (!produto) {
        return res.render('erro-validacao', { mensagemErro: 'Produto não existe' });
      }

      const categorias = await this.prisma.categoria.findMany();
      const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });

      return res.render('produtos/editar-produto', { produto, categorias, usuario });
    } catch (error) {
      console.error('[superadmin.produtoEditId]', error);
      return res.render('produtos/editar-produto', { produto: null, categorias: [] });
    }
  }

  // POST /superadmin/produtos/:idProduto/edit
  async editProdutoId(req, res) {
    try {
      const idProduto = Number(req.params.idProduto);
      const { categoria_id, usuario_id, nome, descricao, valor, quantidade } = req.body;
      const file = req.file;

      await this.prisma.produto.update({
        where: { id: idProduto },
        data: {
          categoria_id: categoria_id ? Number(categoria_id) : null,
          usuario_id: usuario_id || null,
          nome,
          descricao,
          valor: valor ? Number(valor) : 0,
          quantidade: quantidade ? Number(quantidade) : 0,
          ...(file?.filename ? { imagem: `/uploads/${file.filename}` } : {}),
        },
      });

      req.flash?.('success', 'Produto atualizado com sucesso!');
      return res.redirect('/superadmin/produtos');
    } catch (error) {
      console.error('[superadmin.editProdutoId]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao atualizar' });
    }
  }

  // POST /superadmin/produtos/:idProduto/remover
  async removerProdutoAdmin(req, res) {
    try {
      const idProduto = Number(req.params.idProduto);
      await this.prisma.produto.delete({ where: { id: idProduto } });
      return res.redirect('/superadmin/produtos');
    } catch (error) {
      console.error('[superadmin.removerProdutoAdmin]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao remover' });
    }
  }

  // ============================
  // FAVORITOS
  // ============================
  // GET /superadmin/promo
  async favorito(req, res) {
    try {
      const favorito = await this.prisma.favoritoProduto.findMany({
        include: { addfavo: true }, // relação "ProdutoFavorito"
      });
      return res.render('produtos/favo-promo', { favorito });
    } catch (error) {
      console.error('[superadmin.favorito]', error);
      return res.sendStatus(404);
    }
  }

  // GET /superadmin/favoritar/:idProduto
  async favoritar(req, res) {
    try {
      const idProduto = Number(req.params.idProduto);
      await this.prisma.favoritoProduto.create({ data: { id_produto: idProduto } });
      return res.redirect('/superadmin/produtos');
    } catch (error) {
      console.error('[superadmin.favoritar]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao favoritar' });
    }
  }

  // ============================
  // USUÁRIOS (cadastro admin)
  // ============================
  // GET /superadmin/enviocadastro
  criarUsuarioGet(req, res) {
    return res.render('cadastro');
  }

  // POST /superadmin/enviocadastro
  async criando(req, res) {
    try {
      const { email, senha, nome } = req.body;
      const senhaB = bcrypt.hashSync(senha, 4);

      const emailReq = await this.prisma.usuario.findFirst({ where: { email } });
      if (emailReq) {
        return res.render('form-servico-erro', { mensagemErro: 'Email já cadastrado' });
      }

      await this.prisma.usuario.create({
        data: { nome, email, senha: senhaB, superusuario: 'ADMIN' },
      });
      return res.redirect('/superadmin/loginempresa');
    } catch (error) {
      console.error('[superadmin.criando]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro no cadastro, tente novamente' });
    }
  }

  // ============================
  // CATEGORIAS
  // ============================
  // GET /superadmin/categorias
  async categoriaAdmin(req, res) {
    try {
      const categorias = await this.prisma.categoria.findMany({ orderBy: { id: 'desc' } });
      return res.render('categorias/admin-categorias', { categorias });
    } catch (error) {
      console.error('[superadmin.categoriaAdmin]', error);
      return res.render('categorias/admin-categorias', { categorias: [] });
    }
  }

  // GET /superadmin/categorias/criar
  categoriaCriar(req, res) {
    return res.render('categorias/form-categorias');
  }

  // POST /superadmin/categorias/criar
  async categoriaCriarPost(req, res) {
    try {
      const file = req.file;
      const { nome } = req.body;

      await this.prisma.categoria.create({
        data: {
          nome,
          imagem: file?.filename ? `/uploads/${file.filename}` : null,
        },
      });

      return res.redirect('/superadmin/categorias');
    } catch (error) {
      console.error('[superadmin.categoriaCriarPost]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao criar' });
    }
  }

  // GET /superadmin/categorias/:idCategoria
  async categoriaId(req, res) {
    try {
      const idCategoria = Number(req.params.idCategoria);

      const categorias = await this.prisma.categoria.findUnique({
        where: { id: idCategoria },
        include: { produtos: true }, // relação "ProdutosDaCategoria"
      });

      return res.render('categorias/ver-categoria', { categorias });
    } catch (error) {
      console.error('[superadmin.categoriaId]', error);
      return res.sendStatus(404);
    }
  }

  // GET /superadmin/categorias/:idCategoria/edit
  async categoriaEditId(req, res) {
    try {
      const idCategoria = Number(req.params.idCategoria);
      const produto = await this.prisma.categoria.findUnique({ where: { id: idCategoria } });
      return res.render('categorias/editar-categorias', { produto });
    } catch (error) {
      console.error('[superadmin.categoriaEditId]', error);
      return res.render('categorias/editar-categorias', { produto: null });
    }
  }

  // POST /superadmin/categorias/:idCategoria/edit
  async categoriaEditPost(req, res) {
    try {
      const idCategoria = Number(req.params.idCategoria);
      const { nome } = req.body;
      const file = req.file;

      await this.prisma.categoria.update({
        where: { id: idCategoria },
        data: {
          nome,
          ...(file?.filename ? { imagem: `/uploads/${file.filename}` } : {}),
        },
      });

      return res.redirect('/superadmin/categorias');
    } catch (error) {
      console.error('[superadmin.categoriaEditPost]', error);
      return res.sendStatus(404);
    }
  }

  // POST /superadmin/categorias/:idCategoria/remove
  async categoriaRemoveId(req, res) {
    try {
      const idCategoria = Number(req.params.idCategoria);
      await this.prisma.categoria.delete({ where: { id: idCategoria } });
      return res.redirect('/superadmin/categorias');
    } catch (error) {
      console.error('[superadmin.categoriaRemoveId]', error);
      return res.sendStatus(404);
    }
  }

  // ============================
  // TESTE
  // ============================
  // GET /superadmin/json
  async jsonPedido(req, res) {
    try {
      const { data } = await this.axios.get(
        'https://api.mercadopago.com/v1/payments/1307465816?access_token=TEST-8218594776835434-091003-3eab1f89cb25fb2fb5ec4eb39b8159da-258177562'
      );
      return res.json(data);
    } catch (error) {
      console.error('[superadmin.jsonPedido]', error);
      return res.sendStatus(500);
    }
  }
}

module.exports = SuperAdminController;
