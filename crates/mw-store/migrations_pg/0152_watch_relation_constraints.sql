-- As in 0124, let migrate-store defer FK checks until commit while ordinary
-- writes continue to check them immediately.
ALTER TABLE account_watch_lease
    ALTER CONSTRAINT account_watch_lease_account_id_fkey DEFERRABLE INITIALLY IMMEDIATE;
ALTER TABLE message_relations
    ALTER CONSTRAINT message_relations_account_id_fkey DEFERRABLE INITIALLY IMMEDIATE,
    ALTER CONSTRAINT message_relations_source_id_fkey DEFERRABLE INITIALLY IMMEDIATE,
    ALTER CONSTRAINT message_relations_sent_id_fkey DEFERRABLE INITIALLY IMMEDIATE;
