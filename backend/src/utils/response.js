/**
 * Standardized API response helpers.
 * Every response follows: { success, message, data?, meta? }
 */

const sendSuccess = (res, { message = 'Success', data = null, meta = null, statusCode = 200 } = {}) => {
  const payload = { success: true, message };
  if (data !== null) payload.data = data;
  if (meta !== null) payload.meta = meta;
  return res.status(statusCode).json(payload);
};

const sendCreated = (res, { message = 'Created', data = null } = {}) => {
  return sendSuccess(res, { message, data, statusCode: 201 });
};

const sendError = (res, { message = 'Internal Server Error', statusCode = 500, errors = null } = {}) => {
  const payload = { success: false, message };
  if (errors !== null) payload.errors = errors;
  return res.status(statusCode).json(payload);
};

const sendUnauthorized = (res, message = 'Unauthorized') => {
  return sendError(res, { message, statusCode: 401 });
};

const sendForbidden = (res, message = 'Forbidden') => {
  return sendError(res, { message, statusCode: 403 });
};

const sendNotFound = (res, message = 'Not found') => {
  return sendError(res, { message, statusCode: 404 });
};

const sendBadRequest = (res, message = 'Bad request', errors = null) => {
  return sendError(res, { message, statusCode: 400, errors });
};

const sendConflict = (res, message = 'Conflict') => {
  return sendError(res, { message, statusCode: 409 });
};

module.exports = {
  sendSuccess,
  sendCreated,
  sendError,
  sendUnauthorized,
  sendForbidden,
  sendNotFound,
  sendBadRequest,
  sendConflict,
};
