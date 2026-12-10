CREATE INDEX idx_submissions_inflight ON submissions (account_id, created_at DESC, id DESC)
    WHERE undo_status IN ('pending', 'uncertain') OR undo_status LIKE 'sending:%';
