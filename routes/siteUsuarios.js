// routes/siteUsuarios.js
const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../lib/prisma');

const router = express.Router();

function setClienteSession(req, u) {
  req.session.cliente = { id: u.id, email: u.email, nome: u.nome };
}

function requireCliente(req, res, next) {
  if (!req.session?.cliente?.id) return res.status(401).json({ error: 'Não autenticado' });
  next();
}

// POST /api/site/registrar  (criar UsuarioComum)
router.post('/registrar', async (req, res) => {
  try {
    const { nome, email, senha, celular } = req.body || {};
    if (!nome || !email || !senha) return res.status(400).json({ error: 'Campos obrigatórios' });

    const ja = await prisma.usuarioComum.findUnique({ where: { email } });
    if (ja) return res.status(409).json({ error: 'E-mail já cadastrado' });

    const senhaHash = await bcrypt.hash(String(senha), 10);
    const u = await prisma.usuarioComum.create({
      data: { nome, email, senha: senhaHash, celular: celular ?? null },
    });

    setClienteSession(req, u);
    return res.status(201).json({ ok: true, user: { id: u.id, nome: u.nome, email: u.email } });
  } catch (e) {
    console.error('POST /site/registrar', e);
    res.status(500).json({ error: 'Falha ao registrar' });
  }
});

// GET /api/site/me
router.get('/me', requireCliente, async (req, res) => {
  const id = String(req.session.cliente.id);
  const u = await prisma.usuarioComum.findUnique({ where: { id } });
  if (!u) return res.status(404).json({ error: 'Usuário não encontrado' });

  res.json({
    id: u.id, nome: u.nome, email: u.email, celular: u.celular ?? null,
    cep: u.cep ?? null, endereco: u.endereco ?? null, cidade: u.cidade ?? null,
    estado: u.estado ?? null, bairro: u.bairro ?? null, numero: u.numero ?? null, cpf: u.cpf ?? null,
  });
});

// PUT /api/site/me  (atualiza dados básicos/endereço)
router.put('/me', requireCliente, async (req, res) => {
  try {
    const id = String(req.session.cliente.id);
    const {
      nome, celular, cep, endereco, cidade, estado, bairro, numero, cpf,
    } = req.body || {};

    await prisma.usuarioComum.update({
      where: { id },
      data: {
        nome: nome ?? undefined,
        celular: celular ?? undefined,
        cep: cep != null ? Number(cep) : undefined,
        endereco: endereco ?? undefined,
        cidade: cidade ?? undefined,
        estado: estado ?? undefined,
        bairro: bairro ?? undefined,
        numero: numero ?? undefined,
        cpf: cpf ?? undefined,
      },
    });

    // reflete nome na sessão
    if (nome) req.session.cliente.nome = nome;
    res.json({ ok: true });
  } catch (e) {
    console.error('PUT /site/me', e);
    res.status(500).json({ error: 'Falha ao atualizar perfil' });
  }
});

// PUT /api/site/me/senha
router.put('/me/senha', requireCliente, async (req, res) => {
  try {
    const id = String(req.session.cliente.id);
    const { senhaAtual, novaSenha } = req.body || {};
    if (!senhaAtual || !novaSenha) return res.status(400).json({ error: 'Campos obrigatórios' });

    const u = await prisma.usuarioComum.findUnique({ where: { id } });
    if (!u) return res.status(404).json({ error: 'Usuário não encontrado' });

    const ok = await bcrypt.compare(String(senhaAtual), u.senha || '');
    if (!ok) return res.status(400).json({ error: 'Senha atual incorreta' });

    const senhaHash = await bcrypt.hash(String(novaSenha), 10);
    await prisma.usuarioComum.update({ where: { id }, data: { senha: senhaHash } });

    res.json({ ok: true });
  } catch (e) {
    console.error('PUT /site/me/senha', e);
    res.status(500).json({ error: 'Falha ao trocar senha' });
  }
});

module.exports = router;
