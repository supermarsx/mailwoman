-- t121-e5: the newest state of each (account, change type) of the `changes`
-- log, as a row, read by key by the state readers (current_state, the joint
-- counters). PostgreSQL writers allocate from it; on SQLite the single writer
-- keeps MAX(state)+1 correct, so the writers are unchanged and this trigger
-- keeps the row at the newest state written (any writer, including
-- migrate-store's copy). Seeded from the log and the retention checkpoint.
CREATE TABLE change_heads (
 account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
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
CREATE TRIGGER change_heads_follow_changes AFTER INSERT ON changes BEGIN
 INSERT INTO change_heads(account_id,type,head) VALUES(NEW.account_id,NEW.type,NEW.state)
 ON CONFLICT(account_id,type) DO UPDATE SET head=excluded.head WHERE excluded.head>change_heads.head;
END;
