-- ============================================================
-- TaskFlow PostgreSQL Schema
-- Run: npm run db:migrate  (from backend/)
-- ============================================================

-- UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- FIX #8: pg_trgm enables trigram-based GIN indexes, which make
-- ILIKE '%search%' queries (leading-wildcard) index-backed.
-- Without this, every ILIKE search is a full sequential scan.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(80)  NOT NULL,
  email       VARCHAR(255) NOT NULL,
  password    TEXT         NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_email_format CHECK (
    email ~* '^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$'
  )
);

-- ── Tasks ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  status      VARCHAR(20)  NOT NULL DEFAULT 'todo',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT tasks_status_check CHECK (status IN ('todo', 'in_progress', 'done'))
);

-- ── Indexes ───────────────────────────────────────────────────

-- Ownership lookup
CREATE INDEX IF NOT EXISTS idx_tasks_user_id
  ON tasks (user_id);

-- Filter by owner + status (covers the most common query pattern)
CREATE INDEX IF NOT EXISTS idx_tasks_user_status
  ON tasks (user_id, status);

-- Pagination ordering: owner + created_at DESC
CREATE INDEX IF NOT EXISTS idx_tasks_user_created
  ON tasks (user_id, created_at DESC);

-- FIX #8: Trigram index on title — enables ILIKE '%search%' to use an index.
-- The original GIN to_tsvector index was never used because the queries
-- used ILIKE, not to_tsquery. This trigram index actually gets used.
CREATE INDEX IF NOT EXISTS idx_tasks_title_trgm
  ON tasks USING gin (title gin_trgm_ops);

-- User email lookup (login)
CREATE INDEX IF NOT EXISTS idx_users_email
  ON users (email);

-- ── Auto-update updated_at ────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_users_updated_at ON users;
CREATE TRIGGER set_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS set_tasks_updated_at ON tasks;
CREATE TRIGGER set_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
