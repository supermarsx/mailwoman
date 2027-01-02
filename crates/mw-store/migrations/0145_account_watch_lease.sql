-- PostgreSQL coordinates account watchers across processes using leases.
-- SQLite has no distributed watchers. Keep the migration versions aligned
-- without creating an unused lease table.
SELECT 1;
