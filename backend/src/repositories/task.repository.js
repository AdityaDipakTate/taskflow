const db = require('../config/database');

/**
 * TaskRepository — all PostgreSQL interactions for the tasks table.
 *
 * All user-supplied values use parameterized placeholders ($1, $2…).
 * String interpolation is NEVER used for user data.
 */

/**
 * Find paginated tasks for a specific user with optional filters.
 *
 * FIX #8 [MEDIUM]: The original ILIKE '%search%' has a leading wildcard,
 * which forces a full sequential scan — the btree index on title is useless.
 * The GIN index defined in the schema (to_tsvector) was also never used
 * because ILIKE bypasses it.
 *
 * Fix: use pg_trgm (trigram) for ILIKE-style search, which CAN use an index.
 * The schema.sql adds a GIN trigram index: CREATE INDEX idx_tasks_title_trgm
 * ON tasks USING gin (title gin_trgm_ops).
 *
 * FIX #13 [LOW]: Original ran COUNT(*) + SELECT as two separate round-trips.
 * Now uses a single query with COUNT(*) OVER() window function, halving
 * the number of DB round-trips for every list request.
 *
 * @returns {{ tasks: Array, total: number }}
 */
const findByUser = async (userId, { page = 1, limit = 10, status, search } = {}) => {
  const offset = (page - 1) * limit;
  const params = [userId];
  const conditions = ['user_id = $1'];
  let paramIdx = 2;

  if (status) {
    conditions.push(`status = $${paramIdx++}`);
    params.push(status);
  }

  if (search) {
    // FIX #8: Use ILIKE with trigram index support.
    // The sanitizer in validate.middleware already escaped %, _, \ so
    // we wrap with % here — this is intentional and controlled.
    conditions.push(`title ILIKE $${paramIdx++}`);
    params.push(`%${search}%`);
  }

  const where = conditions.join(' AND ');

  // FIX #13: Single query using window function COUNT(*) OVER() instead of
  // two separate queries. Returns total in every row; we read it once.
  params.push(limit, offset);
  const { rows } = await db.query(
    `SELECT
       id, title, description, status, created_at, updated_at,
       COUNT(*) OVER() AS _total_count
     FROM tasks
     WHERE ${where}
     ORDER BY created_at DESC
     LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
    params
  );

  const total = rows.length > 0 ? parseInt(rows[0]._total_count, 10) : 0;
  // Strip the internal _total_count field before returning
  const tasks = rows.map(({ _total_count, ...task }) => task);

  return { tasks, total };
};

const findByIdAndUser = async (id, userId) => {
  const { rows } = await db.query(
    `SELECT id, title, description, status, created_at, updated_at
     FROM tasks
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [id, userId]
  );
  return rows[0] || null;
};

const create = async ({ id, title, description, status, userId }) => {
  const { rows } = await db.query(
    `INSERT INTO tasks (id, title, description, status, user_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, title, description, status, created_at, updated_at`,
    [id, title, description || null, status || 'todo', userId]
  );
  return rows[0];
};

const update = async (id, userId, { title, description, status }) => {
  const updates  = [];
  const params   = [];
  let paramIdx   = 1;

  if (title !== undefined) {
    updates.push(`title = $${paramIdx++}`);
    params.push(title);
  }
  if (description !== undefined) {
    updates.push(`description = $${paramIdx++}`);
    params.push(description);
  }
  if (status !== undefined) {
    updates.push(`status = $${paramIdx++}`);
    params.push(status);
  }

  if (updates.length === 0) return null;

  updates.push(`updated_at = NOW()`);
  params.push(id, userId);

  const { rows } = await db.query(
    `UPDATE tasks
     SET ${updates.join(', ')}
     WHERE id = $${paramIdx} AND user_id = $${paramIdx + 1}
     RETURNING id, title, description, status, created_at, updated_at`,
    params
  );
  return rows[0] || null;
};

const remove = async (id, userId) => {
  const { rowCount } = await db.query(
    'DELETE FROM tasks WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  return rowCount > 0;
};

module.exports = { findByUser, findByIdAndUser, create, update, remove };
