CREATE TABLE account_watch_lease (
    account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    owner TEXT NOT NULL,
    fence BIGINT NOT NULL CHECK (fence > 0),
    initial_ready BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL
);
