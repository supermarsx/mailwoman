ALTER TABLE ssh_tunnel ADD COLUMN require_hybrid_kex INTEGER NOT NULL DEFAULT 0 CHECK (require_hybrid_kex IN (0, 1));
