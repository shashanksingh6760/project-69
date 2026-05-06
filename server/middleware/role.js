/**
 * Role-based access middleware.
 * Must be used AFTER the `protect` middleware so that `req.user` is available.
 */

const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied — admin role required',
  });
};

const requireMember = (req, res, next) => {
  if (req.user && ['admin', 'member'].includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied',
  });
};

module.exports = { requireAdmin, requireMember };
