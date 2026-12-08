-- t135: per-account settings cache. A write to a personal settings row
-- (`personal-v2:<kind>:<storage authority>`) appends one authority_change_log
-- row, in the writer's own transaction, with scope_kind 'personal-setting' and
-- the settings key as the incarnation. The key carries the kind and the HMAC
-- storage authority (`msa1_<hex>`), never an account id, address or subject.
-- The in-memory settings cache keeps a document only while the process
-- EpochMirror shows no row for its key since the document was read, so a write
-- made by any process (raw SQL included) is honoured within the mirror bound.
-- Key-filtered by the trigger WHEN, so other settings writes (the write-lock
-- idioms among them) pay nothing. An update that keeps key and value logs
-- nothing. The 0115 prune trigger bounds the log as for every other row.
CREATE TRIGGER personal_setting_change_log_insert AFTER INSERT ON settings
WHEN NEW.key LIKE 'personal-v2:%' BEGIN
 INSERT INTO authority_change_log(scope_kind,incarnation,at) VALUES('personal-setting',NEW.key,CAST((julianday('now')-2440587.5)*86400000.0 AS INTEGER));
END;
CREATE TRIGGER personal_setting_change_log_update AFTER UPDATE ON settings
WHEN (NEW.key IS NOT OLD.key OR NEW.value IS NOT OLD.value)
 AND (OLD.key LIKE 'personal-v2:%' OR NEW.key LIKE 'personal-v2:%') BEGIN
 INSERT INTO authority_change_log(scope_kind,incarnation,at) SELECT 'personal-setting',OLD.key,CAST((julianday('now')-2440587.5)*86400000.0 AS INTEGER) WHERE OLD.key LIKE 'personal-v2:%';
 INSERT INTO authority_change_log(scope_kind,incarnation,at) SELECT 'personal-setting',NEW.key,CAST((julianday('now')-2440587.5)*86400000.0 AS INTEGER) WHERE NEW.key LIKE 'personal-v2:%' AND NEW.key IS NOT OLD.key;
END;
CREATE TRIGGER personal_setting_change_log_delete AFTER DELETE ON settings
WHEN OLD.key LIKE 'personal-v2:%' BEGIN
 INSERT INTO authority_change_log(scope_kind,incarnation,at) VALUES('personal-setting',OLD.key,CAST((julianday('now')-2440587.5)*86400000.0 AS INTEGER));
END;
