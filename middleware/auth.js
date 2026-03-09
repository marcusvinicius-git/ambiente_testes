const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'voa-support-secret-2024';

function requireAuth(req, res, next) {
  const token = req.cookies?.token || req.headers?.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Nao autenticado' });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Token invalido' });
  }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!req.user.is_admin) return res.status(403).json({ error: 'Acesso negado' });
    next();
  });
}

module.exports = { requireAuth, requireAdmin, JWT_SECRET };
