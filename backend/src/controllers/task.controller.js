const taskService = require('../services/task.service');
const { decryptFields } = require('../utils/crypto');
const { sendSuccess, sendCreated } = require('../utils/response');

/**
 * TaskController — handles HTTP request/response for /tasks routes.
 *
 * FIX #2 [CRITICAL]: Removed encryption of API responses.
 * Previously, task descriptions were AES-encrypted in the response and
 * the decryption key was shipped to the browser via VITE_ env vars
 * (which are bundled into public JS). This is security theater —
 * anyone with DevTools could read the key and decrypt everything.
 *
 * Correct model: data is encrypted AT REST in the database.
 * The backend decrypts before sending responses over HTTPS.
 * TLS handles transport security — there is no benefit to
 * encrypting inside an already-encrypted TLS connection with
 * a key that lives in the client.
 *
 * FIX #10 [MEDIUM]: Encryption errors inside .map() were not caught
 * by the surrounding try/catch. Now using a safe wrapper that
 * forwards errors to next(err) via the throw path.
 */

const SENSITIVE_FIELDS = ['description'];

/**
 * Safely decrypt fields — errors are thrown and caught by the
 * controller's try/catch, which forwards them to next(err).
 */
const prepareTask = (task) => {
  try {
    return decryptFields(task, SENSITIVE_FIELDS);
  } catch (err) {
    err.message = `Failed to prepare task payload: ${err.message}`;
    err.statusCode = 500;
    throw err;
  }
};

const getTasks = async (req, res, next) => {
  try {
    const { page, limit, status, search } = req.query;
    const { tasks, pagination } = await taskService.getTasks(req.user.id, {
      page, limit, status, search,
    });
    const preparedTasks = tasks.map(prepareTask);
    return sendSuccess(res, { data: { tasks: preparedTasks }, meta: pagination });
  } catch (err) {
    next(err);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, status } = req.body;
    const task = await taskService.createTask(req.user.id, { title, description, status });
    return sendCreated(res, {
      message: 'Task created.',
      data: { task: prepareTask(task) },
    });
  } catch (err) {
    next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, status } = req.body;
    const task = await taskService.updateTask(req.user.id, id, { title, description, status });
    return sendSuccess(res, {
      message: 'Task updated.',
      data: { task: prepareTask(task) },
    });
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    await taskService.deleteTask(req.user.id, id);
    return sendSuccess(res, { message: 'Task deleted.' });
  } catch (err) {
    next(err);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await taskService.getTaskById(req.user.id, id);
    return sendSuccess(res, { data: { task: prepareTask(task) } });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, createTask, updateTask, deleteTask, getTaskById };
