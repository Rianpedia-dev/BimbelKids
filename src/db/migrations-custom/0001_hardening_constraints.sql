-- Hardening constraints PostgreSQL 19 (jalankan pasca migrasi awal Drizzle)
-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 2. Anti-bentrok ruangan & tentor pada class_sessions (EXCLUDE USING gist)
ALTER TABLE class_sessions
  DROP CONSTRAINT IF EXISTS class_sessions_room_no_overlap;
ALTER TABLE class_sessions
  ADD CONSTRAINT class_sessions_room_no_overlap
  EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
  WHERE (status <> 'cancelled');

ALTER TABLE class_sessions
  DROP CONSTRAINT IF EXISTS class_sessions_tutor_no_overlap;
ALTER TABLE class_sessions
  ADD CONSTRAINT class_sessions_tutor_no_overlap
  EXCLUDE USING gist (tutor_id WITH =, tstzrange(starts_at, ends_at) WITH &&)
  WHERE (status <> 'cancelled');

-- 3. Hak append-only untuk role aplikasi (sesuaikan nama role produksi)
-- DO $$
-- BEGIN
--   IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
--     REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs, quota_ledgers FROM app_user;
--   END IF;
-- END $$;

-- 4. Catatan maintenance berkala PostgreSQL 19 (tanpa blokir read/write):
-- REPACK (CONCURRENTLY) webhook_events;
-- REPACK (CONCURRENTLY) notification_logs;
