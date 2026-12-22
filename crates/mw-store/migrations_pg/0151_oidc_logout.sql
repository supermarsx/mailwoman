-- No tokens or user identifiers. Only the opted-in OIDC provider and endpoint.
ALTER TABLE sessions ADD COLUMN oidc_logout_json TEXT;
ALTER TABLE admin_sessions ADD COLUMN oidc_logout_json TEXT;
