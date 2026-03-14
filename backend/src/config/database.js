const { Pool } = require('pg');

// FIX #6 [HIGH]: Previously both connectionString AND individual host/port/user/password
// were set simultaneously. The pg library prioritises connectionString and silently
// ignores the individual fields, making the config misleading and fragile.
// Now: use DATABASE_URL when available (production/Render), else individual params (local dev).

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        max:                    20,
        idleTimeoutMillis:      30000,
        connectionTimeoutMillis: 2000,
        ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      }
    : {
        host:     process.env.DB_HOST     || 'localhost',
        port:     parseInt(process.env.DB_PORT || '5432', 10),
        database: process.env.DB_NAME     || 'taskflow',
        user:     process.env.DB_USER     || 'postgres',
        password: process.env.DB_PASSWORD || '',
        max:                    20,
        idleTimeoutMillis:      30000,
        connectionTimeoutMillis: 2000,
        ssl: false,
      }
);

pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client:', err.message);
  process.exit(-1);
});

/**
 * Execute a parameterized query safely.
 * All queries MUST use $1, $2… placeholders — never string interpolation.
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    if (process.env.NODE_ENV === 'development') {
      const duration = Date.now() - start;
      console.log(`[DB] ${text.slice(0, 80).replace(/\s+/g, ' ')}… | rows=${result.rowCount} | ${duration}ms`);
    }
    return result;
  } catch (err) {
    console.error('[DB] Query error:', err.message);
    throw err;
  }
};

const getClient = () => pool.connect();

module.exports = { query, getClient, pool };
