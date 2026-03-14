const { body, query, param, validationResult } = require('express-validator');
const { sendBadRequest } = require('../utils/response');

/**
 * Collect validation errors and short-circuit with 400 if any exist.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return sendBadRequest(res, 'Validation failed', formatted);
  }
  next();
};

/* ─── Auth Validators ─────────────────────────────────────────── */

const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters')
    // Strip characters that could be used for injection or XSS in stored names
    .matches(/^[\p{L}\p{N} .'\-]+$/u).withMessage('Name contains invalid characters'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email address')
    .isLength({ max: 255 }).withMessage('Email too long')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
];

const loginRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    // FIX: Limit password length on login too. Without this, an attacker
    // can send a 10MB password string to cause a bcrypt DoS (bcrypt is O(n)
    // on input length for some implementations).
    .isLength({ max: 128 }).withMessage('Password too long'),
];

/* ─── Task Validators ─────────────────────────────────────────── */

const createTaskRules = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 1, max: 200 }).withMessage('Title must be 1–200 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description must be under 2000 characters'),

  body('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Status must be todo, in_progress, or done'),
];

const updateTaskRules = [
  param('id').isUUID(4).withMessage('Invalid task ID'),

  // FIX #7 [MEDIUM]: Previously .optional() alone meant an empty string ''
  // would pass validation and silently wipe the title. Added .notEmpty()
  // so that if the title key is present, it must have a real value.
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: 200 }).withMessage('Title must be under 200 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description must be under 2000 characters'),

  body('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Status must be todo, in_progress, or done'),
];

const taskQueryRules = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
    .toInt(),

  query('status')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Invalid status filter'),

  // FIX #14 [LOW]: Sanitize search term. Without this, a user could send
  // '%%%%' which is a valid LIKE pattern but causes an expensive full-table scan.
  // Also strip leading/trailing % and _ that have special meaning in LIKE queries.
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Search term too long')
    .customSanitizer((val) =>
      // Escape LIKE special characters so user input is treated as literal text
      val ? val.replace(/[%_\\]/g, '\\$&') : val
    ),
];

const taskIdRule = [
  param('id').isUUID(4).withMessage('Invalid task ID'),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  createTaskRules,
  updateTaskRules,
  taskQueryRules,
  taskIdRule,
};
