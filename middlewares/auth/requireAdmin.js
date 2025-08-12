// middlewares/auth/requireAdmin.js
function parseList(str) {
  return String(str || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

module.exports = function requireAdmin(options = {}) {
  const {
    loginPath   = '/superadmin/loginempresa',
    allowIds    = parseList(process.env.ADMIN_IDS),                 // ex.: ADMIN_IDS=uuid1,uuid2
    allowEmails = parseList(process.env.ADMIN_EMAIL),               // ou por e-mail
    allowRoles  = ['ADMIN', 'SUPERADMIN'],                          // papel aceito
  } = options;

  return function (req, res, next) {
    const sess = req.session || {};
    const user = sess.usuarioLogado || sess.usuario;

    if (!sess.estaLogado || !user) {
      sess.returnTo = req.originalUrl;
      return res.redirect(loginPath);
    }

    const id    = String(user.id ?? '');
    const email = String(user.email || '').toLowerCase();
    // 👇 aceita `role` OU `superusuario` da tabela Usuario
    const role  = String(user.role || user.superusuario || '').toUpperCase();

    const ok =
      (role && allowRoles.includes(role)) ||
      (id && allowIds.includes(id)) ||
      (allowEmails.length && allowEmails.includes(email));

    if (ok) return next();

    // debug opcional: deixe enquanto configura
    console.warn('[requireAdmin] bloqueado:', { id, role, email, allowIds, allowRoles, allowEmails });
    return res.status(403).render('form-servico-erro', { mensagemErro: 'Acesso negado' });
  };
};
