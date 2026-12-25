-- 001_lockdown_anon.sql
-- Zero-Anonymous Access Lockdown for Manage Salle v2 ("Dar El Fête")
-- Guarantees the `anon` Postgres role cannot read or write any object in `public`.

REVOKE ALL ON SCHEMA public FROM anon;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;

-- Authenticated Firebase JWT users can reach the schema (strictly governed by RLS)
GRANT USAGE ON SCHEMA public TO authenticated;
