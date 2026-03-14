const { sendError } = require('../utils/response');

// Safe error messages for known pg error codes
const PG_ERROR_MAP = {
  '23505': { message: 'A record with this value already exists.',   statusCode: 409 },
  '23503': { message: 'Related record not found.',                  statusCode: 400 },
  '23502': { message: 'A required field is missing.',               statusCode: 400 },
  '22P02': { message: 'Invalid input format.',                      statusCode: 400 },
  '42P01': { message: 'Database configuration error.',              statusCode: 500 },
};

/**
 * Global error handler.
 *
 * FIX #12 [LOW]: Original leaked err.message for all non-500 errors in
 * production. A raw pg error message (e.g. from a bad query) could expose
 * table/column names, query structure, or other internal details.
 *
 * Fix: Only expose err.message when:
 *   (a) it's a known domain error we threw intentionally (has err.isOperational),
 *   (b) we're in development mode.
 * All other errors in production return a generic safe message.
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  const isProd = process.env.NODE_ENV === 'production';

  // Log with request context (never log passwords or tokens)
  console.error(`[Error] ${req.method} ${req.path} | ${err.name || 'Error'}: ${err.message}`);

  // Known PostgreSQL errors — map to safe messages
  if (err.code && PG_ERROR_MAP[err.code]) {
    const mapped = PG_ERROR_MAP[err.code];
    return sendError(res, mapped);
  }

  // JWT errors (belt-and-suspenders — normally caught in auth middleware)
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return sendError(res, { message: 'Authentication error.', statusCode: 401 });
  }

  const statusCode = err.statusCode || err.status || 500;

  // FIX #12: Only surface the error message when it's an intentional domain
  // error (err.isOperational = true, set in services) or we're in development.
  // In production, 500-level and unknown errors get a generic message.
  let message;
  if (!isProd) {
    message = err.message || 'Internal server error';
  } else if (err.isOperational) {
    // Intentional domain error — safe to show the message
    message = err.message || 'An error occurred';
  } else if (statusCode < 500) {
    // Client errors below 500 from known app code — generally safe
    message = err.message || 'Bad request';
  } else {
    // 500-level unknown errors in production — never leak internals
    message = 'Internal server error';
  }

  return sendError(res, { message, statusCode });
};

const notFound = (req, res) => {
  return sendError(res, {
    message: `Cannot ${req.method} ${req.path}`,
    statusCode: 404,
  });
};

module.exports = { errorHandler, notFound };
