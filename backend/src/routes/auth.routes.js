const { Router } = require('express');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const {
  registerRules,
  loginRules,
  validate,
} = require('../middleware/validate.middleware');

const router = Router();

// POST /auth/register
router.post('/register', registerRules, validate, authController.register);

// POST /auth/login
router.post('/login', loginRules, validate, authController.login);

// POST /auth/logout
router.post('/logout', authenticate, authController.logout);

// GET /auth/me  — verify current session
router.get('/me', authenticate, authController.me);

module.exports = router;
