// middlewares/auth/onlyAdminApi.js
module.exports = function onlyAdminApi() {
  return function (req, res, next) {
    const u = req.session?.usuarioLogado;
    const role = String(u?.role || u?.superusuario || '').toUpperCase();
    const isAdmin = role === 'ADMIN' || u?.superusuario === true;
    if (!u || !isAdmin) {
  return res.status(401).json({ error: 'unauthorized' });
}
    }
    next();
  };
