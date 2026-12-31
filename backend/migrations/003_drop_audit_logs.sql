-- Removes the audit_logs table, which was never used. Run it once on an existing database.
-- A new database doesn't need it, because schema.sql no longer creates the table.
-- It stops without changing anything if the table holds data.
BEGIN;

LOCK TABLE audit_logs IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM audit_logs) THEN
        RAISE EXCEPTION 'audit_logs contains data, so nothing was changed';
    END IF;
END $$;

DROP TABLE audit_logs;

COMMIT;
