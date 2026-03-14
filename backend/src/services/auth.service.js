const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const userRepository = require('../repositories/user.repository');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 12;

/**
 * Create an operational (intentional) error.
 * Setting isOperational = true tells the error handler it's safe
 * to surface the message to the client in production.
 */
const createError = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode   = statusCode;
  err.isOperational = true; // FIX #12 companion: mark as safe-to-surface
  return err;
};

/**
 * Register a new user.
 *
 * FIX #9 [MEDIUM]: The original check-then-insert (emailExists → create)
 * is a TOCTOU race: two simultaneous registrations with the same email
 * could both pass the emailExists() check and then one fails on the DB
 * unique constraint — throwing a raw pg error (code 23505) rather than
 * our friendly 409 message.
 *
 * The errorHandler already maps 23505 → 409, so the race is handled safely,
 * but we remove the redundant pre-check to make the intent explicit and
 * rely on the DB constraint as the single source of truth.
 * The try/catch wraps the insert and re-throws a friendly error on conflict.
 */
const register = async ({ name, email, password }) => {
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await userRepository.create({
      id:       uuidv4(),
      name,
      email,
      password: hashedPassword,
    });
  } catch (err) {
    // pg unique violation on email column
    if (err.code === '23505') {
      throw createError('An account with this email already exists.', 409);
    }
    throw err;
  }

  const token = signToken({ id: user.id, email: user.email });
  return { user, token };
};

/**
 * Log in an existing user.
 * Returns a consistent error message whether email or password is wrong
 * to prevent user enumeration attacks.
 */
const login = async ({ email, password }) => {
  const userWithPassword = await userRepository.findByEmail(email);

  // FIX: Always run bcrypt.compare even if the user isn't found.
  // A timing-side-channel attack could enumerate valid emails by measuring
  // the response time difference between "user not found" (fast) and
  // "wrong password" (slow, bcrypt). Running a dummy compare equalises timing.
  const dummyHash = '$2a$12$dummyhashfortimingequalisation...................';
  const passwordToCheck = userWithPassword ? userWithPassword.password : dummyHash;
  const isMatch = await bcrypt.compare(password, passwordToCheck);

  if (!userWithPassword || !isMatch) {
    throw createError('Invalid email or password.', 401);
  }

  const { password: _pw, ...user } = userWithPassword;
  const token = signToken({ id: user.id, email: user.email });
  return { user, token };
};

const getProfile = async (userId) => {
  const user = await userRepository.findById(userId);
  if (!user) throw createError('User not found.', 404);
  return user;
};

module.exports = { register, login, getProfile };
