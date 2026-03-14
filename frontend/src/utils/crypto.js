/**
 * Frontend crypto utility.
 *
 * FIX #2 [CRITICAL]: The original implementation shipped the AES encryption
 * key to the browser via VITE_ENCRYPTION_KEY. Any VITE_ variable is compiled
 * into the public JavaScript bundle — visible to anyone who opens DevTools.
 * Shipping an encryption key to the client completely defeats encryption.
 *
 * Correct architecture: the backend decrypts sensitive fields BEFORE sending
 * them in API responses. The frontend receives plaintext and never needs
 * the key at all.
 *
 * These are now pass-through no-ops. The backend handles all crypto.
 */

export const decryptField  = async (value) => value;
export const decryptTask   = async (task)  => task;
export const decryptTasks  = async (tasks) => tasks ?? [];
