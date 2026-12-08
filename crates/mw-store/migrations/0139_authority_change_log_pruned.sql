-- t121-p1-e1: PostgreSQL's 0139 adds a durable watermark of the change-log rows
-- its background pruner deleted (review t49pg-e5 A-PG-1). SQLite prunes through
-- the 0115 trigger by seq horizon, which the poll already detects from seq alone,
-- without a clock, so nothing here reads or writes this table. It exists so both
-- backends have the same tables (migrate-store compares the two schemas).
CREATE TABLE authority_change_log_pruned (
 id INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
 max_xid TEXT NOT NULL
);
INSERT INTO authority_change_log_pruned(id,max_xid) VALUES (1,'0');
