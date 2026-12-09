-- Exact Rust Unicode/IDNA normalization is materialized by the store.
ALTER TABLE mail_user ADD COLUMN access_identity TEXT;
CREATE INDEX idx_mail_user_held_access_identity ON mail_user(access_identity COLLATE "C")
    WHERE status IN ('disabled','deleting','deleted') AND access_identity IS NOT NULL;
CREATE INDEX idx_mail_user_unindexed_holds ON mail_user(address)
    WHERE status IN ('disabled','deleting','deleted') AND access_identity IS NULL;

-- A raw address edit must never leave the old admission key on the row.
CREATE FUNCTION mw_clear_mail_user_access_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.access_identity := NULL;
    RETURN NEW;
END;
$$;
CREATE TRIGGER mail_user_clear_access_identity
BEFORE UPDATE OF address ON mail_user
FOR EACH ROW WHEN (NEW.address IS DISTINCT FROM OLD.address)
EXECUTE FUNCTION mw_clear_mail_user_access_identity();
