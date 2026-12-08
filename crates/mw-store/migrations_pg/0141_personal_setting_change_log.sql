-- t135: per-account settings cache; see the SQLite migration. A write to a
-- personal settings row (`personal-v2:<kind>:<storage authority>`) appends one
-- authority_change_log row in the writer's transaction (xid from the 0120
-- column default), scope_kind 'personal-setting', the settings key as the
-- incarnation. Filtered by trigger WHEN clauses, so other settings writes do
-- not call the function. TRUNCATE gives settings a new relfilenode, which
-- changes the publication schema stamp, so every mirror flushes on its next
-- poll. ENABLE ALWAYS: also fires under session_replication_role=replica.
CREATE FUNCTION mw_personal_setting_change_log() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP<>'INSERT' AND OLD.key LIKE 'personal-v2:%' THEN
  INSERT INTO authority_change_log(scope_kind,incarnation,at) VALUES('personal-setting',OLD.key,floor(extract(epoch FROM clock_timestamp())*1000)::bigint);
 END IF;
 IF TG_OP<>'DELETE' AND NEW.key LIKE 'personal-v2:%' AND (TG_OP='INSERT' OR NEW.key IS DISTINCT FROM OLD.key) THEN
  INSERT INTO authority_change_log(scope_kind,incarnation,at) VALUES('personal-setting',NEW.key,floor(extract(epoch FROM clock_timestamp())*1000)::bigint);
 END IF;
 RETURN NULL;
END; $$;
CREATE TRIGGER personal_setting_change_log_insert AFTER INSERT ON settings FOR EACH ROW
 WHEN (NEW.key LIKE 'personal-v2:%') EXECUTE FUNCTION mw_personal_setting_change_log();
CREATE TRIGGER personal_setting_change_log_update AFTER UPDATE ON settings FOR EACH ROW
 WHEN ((NEW.key IS DISTINCT FROM OLD.key OR NEW.value IS DISTINCT FROM OLD.value)
  AND (OLD.key LIKE 'personal-v2:%' OR NEW.key LIKE 'personal-v2:%')) EXECUTE FUNCTION mw_personal_setting_change_log();
CREATE TRIGGER personal_setting_change_log_delete AFTER DELETE ON settings FOR EACH ROW
 WHEN (OLD.key LIKE 'personal-v2:%') EXECUTE FUNCTION mw_personal_setting_change_log();
ALTER TABLE settings ENABLE ALWAYS TRIGGER personal_setting_change_log_insert;
ALTER TABLE settings ENABLE ALWAYS TRIGGER personal_setting_change_log_update;
ALTER TABLE settings ENABLE ALWAYS TRIGGER personal_setting_change_log_delete;
DO $bind_personal_setting_change_log$
BEGIN
 EXECUTE format('ALTER FUNCTION %I.mw_personal_setting_change_log() SET search_path TO pg_catalog,%I',current_schema(),current_schema());
END;
$bind_personal_setting_change_log$;
