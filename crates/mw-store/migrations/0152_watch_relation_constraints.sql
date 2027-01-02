-- PostgreSQL needs deferrable constraints for the migrate-store transaction.
-- No corresponding change to the SQLite schema is required.
SELECT 1;
