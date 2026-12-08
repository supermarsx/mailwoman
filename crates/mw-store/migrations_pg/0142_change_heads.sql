-- t121-e5: the newest state of each (account, change type) of the `changes`
-- log, as a row. A change writer allocates its state with
--   INSERT INTO change_heads(account_id,type,head) VALUES(...,1)
--   ON CONFLICT(account_id,type) DO UPDATE SET head=change_heads.head+1
--   RETURNING head
-- in the same statement that inserts the change rows (a data-modifying CTE),
-- instead of reading MAX(state)+1 from the log. The row lock orders writers
-- and the update reads the newest committed head, so the allocation is
-- correct inside one statement; the writers still take the per-account
-- change-log lock first (advisory 719304), so the lock order is unchanged.
-- State readers (current_state, the joint counters) read the row by key.
-- Seeded from the log and the retention checkpoint, so the next state of an
-- existing type continues where the log is; a type an account never wrote
-- has no row and starts at 1. change_heads is a separate table rather than
-- columns on mail_data_accounts because that row is created lazily by the
-- 0131/0133 triggers and deleted on account delete and rename.
CREATE TABLE change_heads (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE,
 type TEXT NOT NULL,
 head BIGINT NOT NULL,
 PRIMARY KEY(account_id,type)
);
INSERT INTO change_heads(account_id,type,head)
SELECT logged.account_id,logged.type,MAX(logged.state) FROM (
 SELECT account_id,type,MAX(state) AS state FROM changes GROUP BY account_id,type
 UNION ALL SELECT account_id,type,head_state AS state FROM change_log_checkpoint
) logged JOIN accounts a ON a.id=logged.account_id
GROUP BY logged.account_id,logged.type;
