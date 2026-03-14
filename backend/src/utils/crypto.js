const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16; // AES block size

// Validate key at startup — fail fast rather than silently using a wrong key
const _rawKey = process.env.ENCRYPTION_KEY;
if (!_rawKey || _rawKey.length !== 64) {
  throw new Error('ENCRYPTION_KEY must be a 64-character hex string (32 bytes)');
}
const KEY = Buffer.from(_rawKey, 'hex');

/**
 * Encrypt a plaintext string using AES-256-CBC.
 *
 * FIX: A fresh random IV is generated for every encryption call.
 * The IV is prepended to the ciphertext (IV is not secret — it just
 * must be unique per encryption). Output format: base64(iv + ciphertext).
 *
 * Previously a fixed IV was reused across all calls. This made encryption
 * deterministic: identical plaintexts always produced identical ciphertexts,
 * which leaks information (an attacker can see which tasks share the same
 * description without decrypting them).
 *
 * @param {string} plaintext
 * @returns {string} base64-encoded  iv‖ciphertext
 */
const encrypt = (plaintext) => {
  if (plaintext === null || plaintext === undefined || plaintext === '') return plaintext;
  try {
    const iv     = crypto.randomBytes(IV_LENGTH); // unique IV per call
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    const encrypted = Buffer.concat([
      cipher.update(String(plaintext), 'utf8'),
      cipher.final(),
    ]);
    // Prepend IV so decrypt() can extract it
    return Buffer.concat([iv, encrypted]).toString('base64');
  } catch (err) {
    console.error('[Crypto] Encrypt error:', err.message);
    throw new Error('Encryption failed');
  }
};

/**
 * Decrypt an AES-256-CBC encrypted base64 string.
 * Expects format: base64(iv‖ciphertext) as produced by encrypt().
 *
 * @param {string} ciphertext - base64-encoded iv‖ciphertext
 * @returns {string} plaintext
 */
const decrypt = (ciphertext) => {
  if (ciphertext === null || ciphertext === undefined || ciphertext === '') return ciphertext;
  try {
    const buf      = Buffer.from(ciphertext, 'base64');
    const iv       = buf.subarray(0, IV_LENGTH);        // first 16 bytes = IV
    const payload  = buf.subarray(IV_LENGTH);           // remainder = ciphertext
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
    const decrypted = Buffer.concat([
      decipher.update(payload),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch (err) {
    console.error('[Crypto] Decrypt error:', err.message);
    throw new Error('Decryption failed');
  }
};

/**
 * Selectively encrypt specified fields in a plain object.
 * @param {Object}   obj    - Source object
 * @param {string[]} fields - Field names to encrypt
 * @returns {Object} new object with encrypted fields
 */
/**
 * Selectively encrypt specified fields in a plain object.
 * Returns a new object — does not mutate the original.
 */
const encryptFields = (obj, fields = []) => {
  const result = { ...obj };
  for (const field of fields) {
    if (result[field] !== undefined && result[field] !== null && result[field] !== '') {
      result[field] = encrypt(String(result[field]));
    }
  }
  return result;
};

/**
 * Selectively decrypt specified fields in a plain object.
 */
const decryptFields = (obj, fields = []) => {
  const result = { ...obj };
  for (const field of fields) {
    if (result[field] !== undefined && result[field] !== null && result[field] !== '') {
      result[field] = decrypt(result[field]);
    }
  }
  return result;
};

module.exports = { encrypt, decrypt, encryptFields, decryptFields };
