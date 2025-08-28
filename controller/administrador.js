const bcrypt = require('bcrypt');

/** Helpers ---------------------------- */
function toInt(n) {
  if (n === undefined || n === null || n === '') return 0;
  const x = Number.parseInt(String(n), 10);
  return Number.isNaN(x) ? 0 : x;
}

function toBool(v) {
  if (typeof v === 'boolean') return v;
  return v === 'on' || v === 'true' || v === '1';
}

function computeAtivo(ativoInput, quantidadeNumber) {
  return toBool(ativoInput) && toInt(quantidadeNumber) > 0;
}

function getUploadFiles(req, names = ['imagens', 'imagem']) {
  // upload.any() => req.files é array
  if (Array.isArray(req.files)) {
    return req.files.filter(f => names.includes(f.fieldname));
  }
  // upload.fields(...) => req.files é objeto { nome: [files] }
  if (req.files && typeof req.files === 'object') {
    return names.flatMap(n => req.files[n] || []);
  }
  // upload.single(...) fallback
  if (req.file && names.includes(req.file.fieldname || 'imagem')) {
    return [req.file];
  }
  return [];
}

// Aceita "1234.56" ou "1.234,56" (BR) e também números já como Number
function toMoneyNumber(v) {
  if (v === undefined || v === null || v === '') return 0;
  if (typeof v === 'number') return v;
  let s = String(v).trim().replace(/\s/g, '');
  if (s.includes(',') && (s.includes('.') || s.match(/,\d{1,2}$/))) {
    s = s.replace(/\./g, '').replace(',', '.');
  }
  const n = Number.parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
}

// Clamp de percentual (1..90)
function clampPercent(n) {
  return Math.max(1, Math.min(90, Math.round(Number(n) || 0)));
}

// Datas auxiliares
function toDateOrNull(v) {
  if (!v) return null;
  const d = new Date(String(v));
  return isNaN(d.getTime()) ? null : d;
}

/** Anti-lock helpers ------------------ */
function isLockTimeout(err) {
  return /Lock wait timeout|code:\s*1205/i.test(String(err?.message || ''));
}

async function withPrismaRetry(prisma, run, { retries = 3, baseDelayMs = 250 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      // Falha rápida nesta sessão (em vez de travar 50s)
      await prisma.$executeRawUnsafe('SET SESSION innodb_lock_wait_timeout = 5');
      return await run();
    } catch (e) {
      lastErr = e;
      if (!isLockTimeout(e) || attempt === retries) break;
      // pequeno backoff incremental
      await new Promise(r => setTimeout(r, baseDelayMs * attempt));
    }
  }
  throw lastErr;
}

/** Controller ------------------------- */
class SuperAdminController {
  constructor({ prisma, axios }) {
    this.prisma = prisma;
    this.axios = axios;
  }

  // ============================
  // AUTH / DASHBOARD
  // ============================
  loginEmpresa(req, res) {
    if (req.query.fail) {
      return res.render('form-servico-erro', { mensagemErro: 'erro no login' });
    }
    return res.render('login-empresa');
  }

  async loginEmpresaPost(req, res) {
    try {
      const { email, senha } = req.body;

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
  async produtosAdmin(req, res) {
    try {
      const usuarioId = req.session.usuarioLogado.id;

      const produtos = await this.prisma.produto.findMany({
        orderBy: { createdAt: 'desc' },
      });

      const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });

      return res.render('produtos/admin-produtos', { calca: produtos, produtos, usuario });
    } catch (error) {
      console.error('[superadmin.produtosAdmin]', error);
      return res.render('produtos/admin-produtos', { calca: [], produtos: [] });
    }
  }

  async criarProdutosAdmin(req, res, next) {
    try {
      const usuarioId = req.session?.usuarioLogado?.id;
      const [categorias, usuario] = await Promise.all([
        this.prisma.categoria.findMany({ orderBy: { nome: 'asc' } }),
        usuarioId ? this.prisma.usuario.findUnique({ where: { id: usuarioId } }) : null,
      ]);

      return res.render('superadmin/produtos/criar', {
        titulo: 'Criar produto',
        categorias,
        usuario,
        old: {},
        errors: [],
        success: req.flash ? req.flash('success') : null,
        error: req.flash ? req.flash('error') : null,
        csrfToken: req.csrfToken ? req.csrfToken() : null,
        produto: null,
      });
    } catch (e) {
      console.error('[criarProdutosAdmin]', e);
      return next(e);
    }
  }

  async criarProdutoAdminPost(req, res, next) {
    try {
      const {
        nome,
        descricao,
        preco,                // novo
        valor,                // antigo
        estoque,              // novo
        quantidade,           // antigo
        categoriaId,          // novo
        categoria_id,         // antigo
        usuario_id,           // opcional
        ativo,                // checkbox
        // promo (aliases)
        emPromocao, em_promocao, onSale, promocao,
        descontoPercent, desconto_percent, percentual, discount,
        promoIniciaEm, promo_inicia_em, saleStartsAt, startsAt,
        promoTerminaEm, promo_termina_em, saleEndsAt, endsAt,
      } = req.body;

      const files = getUploadFiles(req, ['imagens', 'imagem']).slice(0, 5);
      const imagemPrincipal = files[0]?.filename ? `/uploads/${files[0].filename}` : null;

      const valorNumber = toMoneyNumber(preco ?? valor); // REAIS (número)
      const valorInt    = Math.round(valorNumber * 100); // INT em CENTAVOS ✅
      const qtdNumber   = toInt(estoque ?? quantidade);
      const catId       = (categoriaId ?? categoria_id) ? toInt(categoriaId ?? categoria_id) : null;
      const sessUserId  = req.session?.usuarioLogado?.id || null;
      const usuarioId   = usuario_id || sessUserId;

      // calcula ativo efetivo: checkbox + estoque > 0
      const ativoEfetivo = computeAtivo(ativo, qtdNumber);

      // ------ Promo (criação) ------
      const promoFlagRaw = emPromocao ?? em_promocao ?? onSale ?? promocao;
      const promoAtiva = promoFlagRaw === true || promoFlagRaw === 'true' || promoFlagRaw === '1' || promoFlagRaw === 'on';

      const pctRaw = descontoPercent ?? desconto_percent ?? percentual ?? discount;
      const pctNum = pctRaw != null ? clampPercent(pctRaw) : null;

      const startsRaw = promoIniciaEm ?? promo_inicia_em ?? saleStartsAt ?? startsAt;
      const endsRaw   = promoTerminaEm ?? promo_termina_em ?? saleEndsAt ?? endsAt;
      const starts    = toDateOrNull(startsRaw);
      const ends      = toDateOrNull(endsRaw);

      const data = {
        nome,
        descricao,
        imagem: imagemPrincipal,
        valor: valorInt,
        quantidade: qtdNumber,
        ativo: ativoEfetivo,
        categoria_id: catId,
        usuario_id: usuarioId,
        // promo na criação pode vir junto
        emPromocao: !!promoAtiva,
        descontoPercent: promoAtiva ? (pctNum ?? 1) : null,
        promoIniciaEm: promoAtiva ? (starts || null) : null,
        promoTerminaEm: promoAtiva ? (ends   || null) : null,
      };

      // ajusta ordem se invertido
      if (data.emPromocao && data.promoIniciaEm && data.promoTerminaEm && data.promoIniciaEm > data.promoTerminaEm) {
        const tmp = data.promoIniciaEm;
        data.promoIniciaEm = data.promoTerminaEm;
        data.promoTerminaEm = tmp;
      }

      // validações básicas
      const errors = [];
      if (!nome) errors.push({ msg: 'Nome é obrigatório.' });
      if (!descricao) errors.push({ msg: 'Descrição é obrigatória.' });
      if (!catId) errors.push({ msg: 'Categoria é obrigatória.' });
      if (valorInt < 0) errors.push({ msg: 'Preço inválido.' });
      if (qtdNumber < 0) errors.push({ msg: 'Estoque inválido.' });

      if (errors.length) {
        const categorias = await this.prisma.categoria.findMany({ orderBy: { nome: 'asc' } });
        return res.status(400).render('superadmin/produtos/criar', {
          titulo: 'Criar produto',
          categorias,
          usuario: sessUserId ? await this.prisma.usuario.findUnique({ where: { id: sessUserId } }) : null,
          old: { nome, descricao, preco: valorNumber, estoque: qtdNumber, categoriaId: catId, ativo: ativoEfetivo },
          errors,
          success: null,
          error: ['Há erros no formulário.'],
          csrfToken: req.csrfToken ? req.csrfToken() : null,
          produto: null,
        });
      }

      await this.prisma.produto.create({ data });

      if (req.flash) req.flash('success', 'Produto criado com sucesso!');
      return res.redirect('/superadmin/produtos');
    } catch (e) {
      console.error('[criarProdutoAdminPost]', e);
      if (req.flash) req.flash('error', 'Erro ao criar produto.');
      return res.redirect('/superadmin/produtos/criar');
    }
  }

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

  async editProdutoId(req, res) {
    try {
      const idProduto = Number(req.params.idProduto);

      // ⚠️ Nesta rota NÃO atualizamos campos de promoção.
      // Promoção deve ser feita via PATCH dedicado: /api/produtos/:id/promocao

      const {
        categoria_id, categoriaId, usuario_id,
        nome, descricao, valor, preco, quantidade, estoque, ativo,
        // (aliases de promoção IGNORADOS AQUI)
      } = req.body;

      // aceita any/single
      const files = getUploadFiles(req, ['imagens', 'imagem']).slice(0, 5);

      // preço: reais -> centavos (INT)
      const valorNumber = toMoneyNumber(preco ?? valor);
      const valorInt    = Math.round(valorNumber * 100);
      const qtdNumber   = toInt(estoque ?? quantidade);
      const catId       = (categoriaId ?? categoria_id) ? toInt(categoriaId ?? categoria_id) : null;
      const sessUserId  = req.session?.usuarioLogado?.id || null;
      const usuarioId   = usuario_id || sessUserId;
      const ativoEfetivo = computeAtivo(ativo, qtdNumber);

      const data = {
        nome,
        descricao,
        valor: valorInt,
        quantidade: qtdNumber,
        ativo: ativoEfetivo,
        categoria_id: catId,
        usuario_id: usuarioId,
      };
      if (files[0]?.filename) data.imagem = `/uploads/${files[0].filename}`;

      // limpa undefined
      Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);

      // Garantir que campos de promoção não sejam tocados aqui por engano
      delete data.emPromocao;
      delete data.descontoPercent;
      delete data.promoIniciaEm;
      delete data.promoTerminaEm;

      await withPrismaRetry(this.prisma, () =>
        this.prisma.produto.update({ where: { id: idProduto }, data })
      );

      if (req.flash) req.flash('success', 'Produto atualizado com sucesso!');
      return res.redirect('/superadmin/produtos');
    } catch (error) {
      console.error('[superadmin.editProdutoId]', error);
      return res.render('form-servico-erro', { mensagemErro: 'Erro ao atualizar' });
    }
  }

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
  async favorito(req, res) {
    try {
      const favorito = await this.prisma.favoritoProduto.findMany({
        include: { addfavo: true },
      });
      return res.render('produtos/favo-promo', { favorito });
    } catch (error) {
      console.error('[superadmin.favorito]', error);
      return res.sendStatus(404);
    }
  }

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
  criarUsuarioGet(req, res) {
    return res.render('cadastro');
  }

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
  async categoriaAdmin(req, res) {
    try {
      const categorias = await this.prisma.categoria.findMany({ orderBy: { id: 'desc' } });
      return res.render('categorias/admin-categorias', { categorias });
    } catch (error) {
      console.error('[superadmin.categoriaAdmin]', error);
      return res.render('categorias/admin-categorias', { categorias: [] });
    }
  }

  categoriaCriar(req, res) {
    return res.render('categorias/form-categorias');
  }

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

  async categoriaId(req, res) {
    try {
      const idCategoria = Number(req.params.idCategoria);

      const categorias = await this.prisma.categoria.findUnique({
        where: { id: idCategoria },
        include: { produtos: true },
      });

      return res.render('categorias/ver-categoria', { categorias });
    } catch (error) {
      console.error('[superadmin.categoriaId]', error);
      return res.sendStatus(404);
    }
  }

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
