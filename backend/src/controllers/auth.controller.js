const authService = require('../services/auth.service');
const { cookieOptions } = require('../utils/jwt');
const { sendSuccess, sendCreated, sendError } = require('../utils/response');

/**
 * AuthController — handles HTTP request/response for /auth routes.
 * Delegates all business logic to AuthService.
 */

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const { user, token } = await authService.register({ name, email, password });

    res.cookie('token', token, cookieOptions());

    return sendCreated(res, {
      message: 'Account created successfully.',
      data: {
        user: { id: user.id, name: user.name, email: user.email },
      },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.login({ email, password });

    res.cookie('token', token, cookieOptions());

    return sendSuccess(res, {
      message: 'Logged in successfully.',
      data: {
        user: { id: user.id, name: user.name, email: user.email },
      },
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    res.clearCookie('token', {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      path:     '/',
    });
    return sendSuccess(res, { message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await authService.getProfile(req.user.id);
    return sendSuccess(res, {
      data: { user: { id: user.id, name: user.name, email: user.email } },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, logout, me };
