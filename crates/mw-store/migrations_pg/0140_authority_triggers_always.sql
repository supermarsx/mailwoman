-- t121-p1-e1 (review t49pg-e5 A-PG-2): the triggers the bounded guard snapshot
-- relies on fire for every writer.
-- Ordinary (origin) triggers do not fire in a session with
-- session_replication_role=replica (a superuser, a role granted SET on it, or a
-- logical-replication apply worker). Such a write changed sessions, accounts or
-- policy rows with no authority_epoch bump and no change-log row, and changed
-- no catalog row, so a reused guard-snapshot fence stayed valid without limit.
-- ENABLE ALWAYS makes them fire in that case too (0134 did the same for the
-- message projection triggers). The publication schema validator
-- (crates/mw-store/src/native_publication_schema.rs) requires tgenabled='A'
-- from now on, so a later ALTER TABLE ... ENABLE TRIGGER (back to origin-only)
-- disqualifies published inputs instead of passing silently; the change of
-- pg_trigger.xmin also changes the schema stamp, so the mirror flushes.
-- The list is every trigger the validator requires: 0078 (minus the three 0123
-- retired), 0111, 0112, 0114, 0120, 0123 and 0139.
ALTER TABLE setting_policy ENABLE ALWAYS TRIGGER settings_revision_setting_policy;
ALTER TABLE setting_value ENABLE ALWAYS TRIGGER settings_revision_setting_value;
ALTER TABLE personal_setting_value ENABLE ALWAYS TRIGGER settings_revision_personal_setting_value;
ALTER TABLE user_group ENABLE ALWAYS TRIGGER settings_revision_user_group;
ALTER TABLE user_group_member ENABLE ALWAYS TRIGGER settings_revision_user_group_member;
ALTER TABLE feature_profile ENABLE ALWAYS TRIGGER settings_revision_feature_profile;
ALTER TABLE feature_profile_assignment ENABLE ALWAYS TRIGGER settings_revision_feature_profile_assignment;
ALTER TABLE domain_alias ENABLE ALWAYS TRIGGER settings_revision_domain_alias;
ALTER TABLE authority_epoch ENABLE ALWAYS TRIGGER authority_epoch_monotonic;
ALTER TABLE authority_epoch ENABLE ALWAYS TRIGGER authority_epoch_outbox;
ALTER TABLE setting_policy ENABLE ALWAYS TRIGGER authority_setting_policy;
ALTER TABLE setting_value ENABLE ALWAYS TRIGGER authority_setting_value;
ALTER TABLE personal_setting_value ENABLE ALWAYS TRIGGER authority_personal_setting_value;
ALTER TABLE user_group ENABLE ALWAYS TRIGGER authority_user_group;
ALTER TABLE user_group_member ENABLE ALWAYS TRIGGER authority_user_group_member;
ALTER TABLE feature_profile ENABLE ALWAYS TRIGGER authority_feature_profile;
ALTER TABLE feature_profile_assignment ENABLE ALWAYS TRIGGER authority_feature_profile_assignment;
ALTER TABLE feature_user_subject ENABLE ALWAYS TRIGGER authority_feature_user_subject;
ALTER TABLE domain_alias ENABLE ALWAYS TRIGGER authority_domain_alias;
ALTER TABLE domains ENABLE ALWAYS TRIGGER authority_domains;
ALTER TABLE accounts ENABLE ALWAYS TRIGGER authority_accounts;
ALTER TABLE sessions ENABLE ALWAYS TRIGGER authority_sessions;
ALTER TABLE session_principal ENABLE ALWAYS TRIGGER authority_session_principal;
ALTER TABLE identity_principal ENABLE ALWAYS TRIGGER authority_identity_principal;
ALTER TABLE identity_binding ENABLE ALWAYS TRIGGER authority_identity_binding;
ALTER TABLE linked_account ENABLE ALWAYS TRIGGER authority_linked_account;
ALTER TABLE linked_context ENABLE ALWAYS TRIGGER authority_linked_context;
ALTER TABLE mail_user ENABLE ALWAYS TRIGGER authority_mail_user;
ALTER TABLE mail_user_account ENABLE ALWAYS TRIGGER authority_mail_user_account;
ALTER TABLE zeroaccess_accounts ENABLE ALWAYS TRIGGER authority_zeroaccess_accounts;
ALTER TABLE account_restriction ENABLE ALWAYS TRIGGER authority_account_restriction;
ALTER TABLE settings ENABLE ALWAYS TRIGGER authority_settings;
ALTER TABLE domains ENABLE ALWAYS TRIGGER authority_domains_topology;
ALTER TABLE consent_record ENABLE ALWAYS TRIGGER authority_consent_record;
ALTER TABLE authority_subject_anchor ENABLE ALWAYS TRIGGER authority_subject_anchor_gc;
ALTER TABLE settings ENABLE ALWAYS TRIGGER authority_guard_config;
ALTER TABLE authority_epoch ENABLE ALWAYS TRIGGER authority_change_log_epoch;
ALTER TABLE settings_revision ENABLE ALWAYS TRIGGER authority_change_log_revision;
ALTER TABLE settings ENABLE ALWAYS TRIGGER settings_revision_guard_keys;
ALTER TABLE settings ENABLE ALWAYS TRIGGER settings_revision_guard_keys_truncate;
ALTER TABLE authority_change_log ENABLE ALWAYS TRIGGER change_log_pruned_watermark;
