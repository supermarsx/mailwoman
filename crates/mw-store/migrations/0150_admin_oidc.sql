-- Changing any provider parameter withdraws the separate admin approval.
ALTER TABLE sso_config ADD COLUMN admin_policy TEXT;
ALTER TABLE sso_config ADD COLUMN admin_revision TEXT NOT NULL DEFAULT '';
ALTER TABLE admin_sessions ADD COLUMN sso_access TEXT;
