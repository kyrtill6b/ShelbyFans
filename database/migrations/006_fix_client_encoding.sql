-- Migration: Fix PostgreSQL client_encoding to UTF8
--
-- Root cause: If the Supabase project's database was initialised with a
-- client_encoding other than UTF8 (e.g. WIN1252), any text containing
-- multi-byte Unicode characters (arrows →, em-dashes —, smart quotes "", emoji 🎉)
-- will fail with:
--   PostgresError: character with byte sequence 0xe2 0x86 0x92 in encoding
--   "UTF8" has no equivalent in encoding "WIN1252"
--
-- Fix: enforce UTF8 client encoding for every role that PostgREST uses to
-- communicate with PostgreSQL.  These SET clauses are inherited by every
-- session opened under that role.

ALTER ROLE authenticator SET client_encoding TO 'UTF8';
ALTER ROLE anon          SET client_encoding TO 'UTF8';
ALTER ROLE authenticated SET client_encoding TO 'UTF8';
ALTER ROLE service_role  SET client_encoding TO 'UTF8';

-- Ensure the database-level default also uses UTF8 so future roles inherit it.
-- "postgres" is the default Supabase maintenance database name.
ALTER DATABASE postgres SET client_encoding TO 'UTF8';
