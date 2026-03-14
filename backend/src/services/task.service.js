const { v4: uuidv4 } = require('uuid');
const taskRepository = require('../repositories/task.repository');
const { encrypt } = require('../utils/crypto');

/**
 * TaskService — business logic for task management.
 *
 * Encryption model (correct architecture after FIX #2):
 *   WRITE path: encrypt sensitive fields before storing in DB (at-rest encryption)
 *   READ  path: return raw DB data; controller decrypts before response
 *
 * This keeps the encryption key server-side only, never sent to clients.
 */

const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode    = statusCode;
  err.isOperational = true;
  return err;
};

const getTasks = async (userId, { page = 1, limit = 10, status, search } = {}) => {
  const safePage  = Math.max(1, parseInt(page,  10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  const { tasks, total } = await taskRepository.findByUser(userId, {
    page: safePage, limit: safeLimit,
    status: status || null,
    search: search  || null,
  });

  const totalPages = Math.ceil(total / safeLimit);

  return {
    tasks,
    pagination: {
      total, page: safePage, limit: safeLimit, totalPages,
      hasNext: safePage < totalPages,
      hasPrev: safePage > 1,
    },
  };
};

const createTask = async (userId, { title, description, status }) => {
  // Encrypt description at rest before persisting
  const encryptedDescription = description ? encrypt(description) : null;

  return taskRepository.create({
    id:          uuidv4(),
    title,
    description: encryptedDescription,
    status:      status || 'todo',
    userId,
  });
};

const updateTask = async (userId, taskId, updates) => {
  const existing = await taskRepository.findByIdAndUser(taskId, userId);
  if (!existing) throw createError('Task not found.', 404);

  const { title, description, status } = updates;
  if (title === undefined && description === undefined && status === undefined) {
    throw createError('No fields to update.', 400);
  }

  // Encrypt description if it's being updated
  const encryptedDescription = description !== undefined
    ? (description ? encrypt(description) : null)
    : undefined;

  return taskRepository.update(taskId, userId, {
    title,
    description: encryptedDescription,
    status,
  });
};

const deleteTask = async (userId, taskId) => {
  const existing = await taskRepository.findByIdAndUser(taskId, userId);
  if (!existing) throw createError('Task not found.', 404);
  return taskRepository.remove(taskId, userId);
};

const getTaskById = async (userId, taskId) => {
  const task = await taskRepository.findByIdAndUser(taskId, userId);
  if (!task) throw createError('Task not found.', 404);
  return task;
};

module.exports = { getTasks, createTask, updateTask, deleteTask, getTaskById };
