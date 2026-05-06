const jwt      = require('jsonwebtoken');
const User     = require('../models/User');
const AppError = require('../utils/AppError');

/**
 * protect — verifies the Bearer JWT and attaches `req.user`.
 * Must be used before any route that needs an authenticated user.
 *
 * Header format:  Authorization: Bearer <token>
 */
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) return next(new AppError('Not authorized — no token provided', 401));

  try {
    // Verify signature + expiry
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch fresh user (guards against deleted accounts)
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return next(new AppError('The user belonging to this token no longer exists', 401));

    req.user = user;
    next();
  } catch (err) {
    // Let the global error handler format JsonWebTokenError / TokenExpiredError
    next(err);
  }
};

module.exports = { protect };
