-- t121-p1-e1 (review t49pg-e5 A-PG-1): a durable record of what was deleted
-- from authority_change_log, so a reader can tell, without any clock, that rows
-- it had not read yet are gone.
-- Before this, a poller relied on its own monotonic clock (the gap rule) to
-- notice that the pruner may have deleted rows it still needed. A paused or
-- suspended host does not advance that clock, so it could miss a revocation
-- without limit.
-- The statement-level trigger below runs in the deleting transaction, so the
-- deletion and the new watermark commit together or not at all (a crash between
-- them is not possible). It fires for every DELETE, whoever issues it (the
-- mirror's pruner, an older binary's pruner, an operator), and records the
-- largest deleted xid. A poll reads the watermark in its own snapshot and
-- flushes when it is at or above the previous poll snapshot's xmin: every row
-- that poll still needed has an xid at or above that xmin
-- (crates/mw-store/src/authority_publication/mirror.rs, Pruning).
-- TRUNCATE fires no DELETE trigger; it changes the table's relfilenode, which is
-- part of the publication schema stamp, so the next poll flushes instead.
CREATE TABLE authority_change_log_pruned (
 id BIGINT NOT NULL PRIMARY KEY CHECK (id = 1),
 max_xid xid8 NOT NULL
);
INSERT INTO authority_change_log_pruned(id,max_xid) VALUES (1,'0'::xid8);
CREATE FUNCTION mw_authority_change_log_pruned() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO authority_change_log_pruned(id,max_xid)
 SELECT 1,d.xid FROM (SELECT xid FROM pruned_rows ORDER BY xid DESC LIMIT 1) d
 ON CONFLICT(id) DO UPDATE SET max_xid=GREATEST(authority_change_log_pruned.max_xid,EXCLUDED.max_xid);
 RETURN NULL;
END; $$;
CREATE TRIGGER change_log_pruned_watermark AFTER DELETE ON authority_change_log REFERENCING OLD TABLE AS pruned_rows FOR EACH STATEMENT EXECUTE FUNCTION mw_authority_change_log_pruned();
DO $bind_pruned_schema$
BEGIN
 EXECUTE format('ALTER FUNCTION %I.mw_authority_change_log_pruned() SET search_path TO pg_catalog,%I',current_schema(),current_schema());
END;
$bind_pruned_schema$;
