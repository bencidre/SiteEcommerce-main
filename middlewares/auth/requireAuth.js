// middlewares/auth/requireAuth.js
module.exports = function requireAuth(req, res, next) {
  if (!req.session?.estaLogado) {
    // opcional: salvar URL para redirecionar depois do login
    req.session.returnTo = req.originalUrl;
    return res.redirect('/login');
  }
  next();
};
