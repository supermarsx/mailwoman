-- Exact Rust Unicode/IDNA normalization is materialized by the store.
ALTER TABLE mail_user ADD COLUMN access_identity TEXT;
CREATE INDEX idx_mail_user_held_access_identity ON mail_user(access_identity)
    WHERE status IN ('disabled','deleting','deleted') AND access_identity IS NOT NULL;
CREATE INDEX idx_mail_user_unindexed_holds ON mail_user(address)
    WHERE status IN ('disabled','deleting','deleted') AND access_identity IS NULL;

-- A raw address edit must never leave the old admission key on the row.
CREATE TRIGGER mail_user_clear_access_identity
AFTER UPDATE OF address ON mail_user
WHEN NEW.address IS NOT OLD.address AND NEW.access_identity IS NOT NULL
BEGIN
    UPDATE mail_user SET access_identity=NULL WHERE address=NEW.address;
END;
