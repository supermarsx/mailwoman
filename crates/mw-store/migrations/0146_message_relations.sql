CREATE TABLE message_relations (
    account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    source_id TEXT NOT NULL REFERENCES messages(stable_id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('answered', 'forwarded')),
    sent_id TEXT NOT NULL REFERENCES messages(stable_id) ON DELETE CASCADE,
    submitted_at TEXT NOT NULL,
    PRIMARY KEY (account_id, source_id, kind, sent_id)
);
CREATE INDEX idx_message_relations_recent ON message_relations (account_id, source_id, kind, submitted_at DESC, sent_id DESC);
CREATE INDEX idx_message_relations_source ON message_relations (source_id);
CREATE INDEX idx_message_relations_sent ON message_relations (sent_id);
