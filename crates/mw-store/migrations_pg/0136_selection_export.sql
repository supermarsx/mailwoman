-- Short-lived, session/account-bound export snapshots. No message bodies.
CREATE TABLE selection_export (
 session_id TEXT NOT NULL,
 account_id TEXT NOT NULL,
 token_hash TEXT NOT NULL,
 expires_at BIGINT NOT NULL,
 ids_sealed BYTEA NOT NULL,
 PRIMARY KEY (session_id, account_id)
);
CREATE INDEX selection_export_expiry ON selection_export(expires_at);
