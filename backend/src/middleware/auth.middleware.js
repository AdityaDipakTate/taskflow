const { verifyToken } = require('../utils/jwt');
const { sendUnauthorized } = require('../utils/response');

/**
 * Authenticate middleware.
 * Reads JWT from HTTP-only cookie, verifies it, and attaches
 * the decoded user payload to req.user.
 */
const authenticate = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return sendUnauthorized(res, 'Authentication required. Please log in.');
    }

    const decoded = verifyToken(token);
    req.user = decoded; // { id, email, iat, exp }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendUnauthorized(res, 'Session expired. Please log in again.');
    }
    if (err.name === 'JsonWebTokenError') {
      return sendUnauthorized(res, 'Invalid token. Please log in again.');
    }
    return sendUnauthorized(res, 'Authentication failed.');
  }
};

module.exports = { authenticate };
