-- t121-p1-e1: PostgreSQL's 0140 enables the authority and change-log triggers
-- ALWAYS, so they also fire under session_replication_role=replica. SQLite has
-- no replication role: its triggers always fire. This file keeps the two
-- migration directories numbered alike.
SELECT 1;
