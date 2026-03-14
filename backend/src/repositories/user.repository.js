const db = require('../config/database');

/**
 * UserRepository — all PostgreSQL interactions for the users table.
 * All queries use parameterized placeholders ($1, $2…) to prevent SQL injection.
 */

const findByEmail = async (email) => {
  const { rows } = await db.query(
    'SELECT id, name, email, password, created_at FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
  return rows[0] || null;
};

const findById = async (id) => {
  const { rows } = await db.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1 LIMIT 1',
    [id]
  );
  return rows[0] || null;
};

const create = async ({ id, name, email, password }) => {
  const { rows } = await db.query(
    `INSERT INTO users (id, name, email, password)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, created_at`,
    [id, name, email, password]
  );
  return rows[0];
};

const emailExists = async (email) => {
  const { rows } = await db.query(
    'SELECT 1 FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
  return rows.length > 0;
};

module.exports = { findByEmail, findById, create, emailExists };
