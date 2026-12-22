-- One directory per canonical domain. Token rotation leaves ownership intact.
CREATE TABLE scim_token (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    domain TEXT NOT NULL,
    digest TEXT NOT NULL UNIQUE,
    created_at BIGINT NOT NULL,
    last_used_at BIGINT,
    revoked_at BIGINT
);
CREATE TABLE scim_resource (
    id TEXT PRIMARY KEY NOT NULL,
    domain TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('User','Group')),
    name TEXT NOT NULL,
    folded_name TEXT NOT NULL,
    external_id TEXT,
    display_name TEXT NOT NULL,
    address TEXT UNIQUE REFERENCES mail_user(address) ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE,
    revision TEXT NOT NULL,
    removed_at BIGINT,
    UNIQUE (domain,kind,folded_name),
    UNIQUE (domain,kind,external_id),
    CHECK ((address IS NULL AND kind='Group') OR (address IS NOT NULL AND kind='User'))
);
CREATE INDEX scim_page ON scim_resource(domain,kind,id) WHERE removed_at IS NULL;
CREATE TABLE scim_member (
    group_id TEXT NOT NULL REFERENCES scim_resource(id) ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE,
    user_id TEXT NOT NULL REFERENCES scim_resource(id) ON DELETE CASCADE DEFERRABLE INITIALLY IMMEDIATE,
    PRIMARY KEY (group_id,user_id)
);
CREATE INDEX scim_user_groups ON scim_member(user_id,group_id);
