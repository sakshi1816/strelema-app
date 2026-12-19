const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');

function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Authentication required'));
  try {
    req.user = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    return next();
  } catch {
    return next(new HttpError(401, 'Invalid or expired token'));
  }
}

const requireRole = (...roles) => (req, res, next) => (
  roles.includes(req.user && req.user.role)
    ? next()
    : next(new HttpError(403, 'Your role is not allowed to perform this action'))
);

module.exports = { authenticate, requireRole };
