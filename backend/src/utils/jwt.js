const jwt = require('jsonwebtoken');

const JWT_SECRET  = process.env.JWT_SECRET;
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '7d';

// FIX: Enforce minimum secret length. Short secrets are brute-forceable.
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long');
}

/**
 * Parse a JWT expiry string like "7d", "24h", "3600" into milliseconds.
 * Used to keep cookie maxAge in sync with token expiry.
 */
const parseExpiryMs = (expiry) => {
  if (typeof expiry === 'number') return expiry * 1000;
  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  const match  = String(expiry).match(/^(\d+)([smhd])$/);
  if (match) return parseInt(match[1], 10) * (units[match[2]] || 1000);
  return 7 * 86_400_000; // default 7 days
};

const TOKEN_MAX_AGE_MS = parseExpiryMs(JWT_EXPIRES);

/**
 * Sign a JWT payload.
 *
 * FIX: algorithm is now explicitly 'HS256'. Without this, a crafted token
 * with alg:"none" in the header could pass verification in some library
 * versions. Explicit algorithm enforcement closes that attack vector.
 *
 * @param {Object} payload
 * @returns {string} signed token
 */
const signToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    algorithm: 'HS256',   // FIX: explicit — never allow alg:none
    expiresIn: JWT_EXPIRES,
  });
};

/**
 * Verify and decode a JWT.
 *
 * FIX: algorithms whitelist passed to verify(). This prevents an attacker
 * from crafting a token with alg:"none" or switching to an asymmetric
 * algorithm using a public key as the secret.
 *
 * @param {string} token
 * @returns {Object} decoded payload
 */
const verifyToken = (token) => {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ['HS256'], // FIX: explicit whitelist — reject alg:none, RS256, etc.
  });
};

/**
 * Cookie options for storing JWT securely.
 *
 * FIX: maxAge is now derived from TOKEN_MAX_AGE_MS so cookie lifetime
 * always matches the JWT expiry. Previously maxAge was hardcoded to 7 days
 * while JWT_EXPIRES_IN could be set to anything, creating a window where
 * an expired token still lived in an active cookie (or vice-versa).
 */
const cookieOptions = () => ({
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge:   TOKEN_MAX_AGE_MS,  // FIX: synced with JWT expiry
  path:     '/',
});

module.exports = { signToken, verifyToken, cookieOptions, TOKEN_MAX_AGE_MS };
