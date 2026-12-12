// Scoped API-key / OAuth / MCP-key types (SPEC §20.1/§20.3, plan §2.3/§2.6, §3 e8).
// The UI model (`ApiKeyScope`, camelCase) mirrors `mw-oauth::Scope`; `scopeToWire`
// serializes it to the FROZEN `mw-oauth` serde JSON shape the server consumes (e3/e11).

/** Selects the accounts/folders a scope applies to (mirrors `ScopeSelector`). */
export type ScopeSelector = { readonly kind: 'all' } | { readonly kind: 'subset'; readonly ids: readonly string[] };

/** The typed capability set shown in the key-create + consent UIs (mirrors `Scope`, §2.3). */
export interface ApiKeyScope {
  readonly read: boolean;
  readonly send: boolean;
  readonly delete: boolean;
  readonly accounts: ScopeSelector;
  readonly folders: ScopeSelector;
  readonly mail: boolean;
  readonly pim: boolean;
  readonly scripts: boolean;
  readonly ipAllowlist: readonly string[];
  readonly expiresAt: string | null;
  readonly rateLimit: number | null;
  readonly mcpTools: readonly string[];
  readonly apiTools: readonly string[];
  readonly unattendedSend: boolean;
}

/** The safest default scope (read-only, single account, mail-only). */
export function readOnlyScope(accountId: string): ApiKeyScope {
  return {
    read: true,
    send: false,
    delete: false,
    accounts: { kind: 'subset', ids: [accountId] },
    folders: { kind: 'all' },
    mail: true,
    pim: false,
    scripts: false,
    ipAllowlist: [],
    expiresAt: null,
    rateLimit: null,
    mcpTools: [],
    apiTools: [],
    unattendedSend: false,
  };
}

/** The FROZEN `mw-oauth::ScopeSelector` serde JSON (kebab-case externally-tagged enum). */
export type WireScopeSelector = 'all' | { subset: string[] };

/** The FROZEN `mw-oauth::Scope` serde JSON (snake_case fields). */
export interface WireScope {
  read: boolean;
  send: boolean;
  delete: boolean;
  accounts: WireScopeSelector;
  folders: WireScopeSelector;
  mail: boolean;
  pim: boolean;
  scripts: boolean;
  ip_allowlist: string[];
  expires_at: string | null;
  rate_limit: number | null;
  mcp_tools: string[];
  api_tools?: string[];
  unattended_send: boolean;
}

function selectorToWire(sel: ScopeSelector): WireScopeSelector {
  return sel.kind === 'all' ? 'all' : { subset: [...sel.ids] };
}

/** Serialize the UI scope into the `mw-oauth` wire shape the server enforces. */
export function scopeToWire(scope: ApiKeyScope): WireScope {
  return {
    read: scope.read,
    send: scope.send,
    delete: scope.delete,
    accounts: selectorToWire(scope.accounts),
    folders: selectorToWire(scope.folders),
    mail: scope.mail,
    pim: scope.pim,
    scripts: scope.scripts,
    ip_allowlist: [...scope.ipAllowlist],
    expires_at: scope.expiresAt,
    rate_limit: scope.rateLimit,
    mcp_tools: [...scope.mcpTools],
    ...(scope.apiTools.length ? { api_tools: [...scope.apiTools] } : {}),
    unattended_send: scope.unattendedSend,
  };
}

function selectorFromWire(sel: WireScopeSelector): ScopeSelector {
  return sel === 'all' ? { kind: 'all' } : { kind: 'subset', ids: [...sel.subset] };
}

/** Parse a server-provided `mw-oauth` wire scope back into the UI model (for consent). */
export function scopeFromWire(wire: WireScope): ApiKeyScope {
  return {
    read: wire.read,
    send: wire.send,
    delete: wire.delete,
    accounts: selectorFromWire(wire.accounts),
    folders: selectorFromWire(wire.folders),
    mail: wire.mail,
    pim: wire.pim,
    scripts: wire.scripts ?? false,
    ipAllowlist: [...wire.ip_allowlist],
    expiresAt: wire.expires_at,
    rateLimit: wire.rate_limit,
    mcpTools: [...wire.mcp_tools],
    apiTools: [...(wire.api_tools ?? [])],
    unattendedSend: wire.unattended_send,
  };
}

/** A stored (never-secret) API-key record listed in the UI (mirrors `ApiKey`, minus hash). */
export interface ApiKeyRecord {
  readonly prefix: string;
  readonly label: string;
  readonly accountId: string;
  readonly scope: ApiKeyScope;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
  readonly revokedAt: string | null;
  /** Whether an admin countersigned this key's `unattended_send` (see §2.4). */
  readonly unattendedSendApproved: boolean;
}

/** The shown-ONCE mint result (`mwk_<prefix>.<secret>` display token). */
export interface MintedKey {
  readonly displayToken: string;
  readonly record: ApiKeyRecord;
}

/**
 * The MCP tool ids grantable per key (SPEC §20.3 / plan §2.4). The checkbox text
 * lives in apikeys.ftl as `apikeys-tool-<id>-label` / `-desc` (dots become dashes).
 */
export const MCP_TOOL_GROUPS = ["messages", "contacts", "attachments", "templates", "events", "outbox", "spam", "sent", "drafts", "trash", "folders", "settings", "notifications", "calendar", "tasks", "notes", "keys"] as const;
export type McpToolGroup = typeof MCP_TOOL_GROUPS[number];

export interface McpTool {
  readonly id: string;
  readonly group: McpToolGroup;
  readonly surface: 'mail' | 'pim';
  readonly verb: 'read' | 'send' | 'delete';
  readonly warning?: 'delete-mail' | 'delete-folder' | 'delete-record' | 'release' | 'share' | 'export' | 'calendar' | 'settings' | 'templates' | 'template-edit' | 'archive';
  readonly mcpOnly?: boolean;
}

export const MCP_TOOLS: readonly McpTool[] = [
  { id: 'mail.search', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.read', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.send', group: 'messages', surface: 'mail', verb: 'send' },
  { id: 'mail.mark_read', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.flag', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.move', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.archive', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.smart_archive_preview', group: 'messages', surface: 'mail', verb: 'read' },
  { id: 'mail.smart_archive', group: 'messages', surface: 'mail', verb: 'send', warning: 'archive' },
  { id: 'mail.forward', group: 'messages', surface: 'mail', verb: 'send', warning: 'share' },
  { id: 'mail.delete', group: 'messages', surface: 'mail', verb: 'delete', warning: 'delete-mail' },
  { id: 'contacts.read', group: 'contacts', surface: 'pim', verb: 'read' },
  { id: 'contacts.books', group: 'contacts', surface: 'pim', verb: 'read' },
  { id: 'contacts.write', group: 'contacts', surface: 'pim', verb: 'send' },
  { id: 'contacts.export', group: 'contacts', surface: 'pim', verb: 'read', warning: 'export' },
  { id: 'contacts.delete', group: 'contacts', surface: 'pim', verb: 'delete', warning: 'delete-record' },
  { id: 'attachments.list', group: 'attachments', surface: 'mail', verb: 'read' },
  { id: 'attachments.download', group: 'attachments', surface: 'mail', verb: 'read' },
  { id: 'attachments.forward', group: 'attachments', surface: 'mail', verb: 'send', warning: 'share' },
  { id: 'templates.list', group: 'templates', surface: 'mail', verb: 'read' },
  { id: 'templates.personal_list', group: 'templates', surface: 'mail', verb: 'read' },
  { id: 'templates.write', group: 'templates', surface: 'mail', verb: 'send', warning: 'template-edit' },
  { id: 'templates.delete', group: 'templates', surface: 'mail', verb: 'delete', warning: 'delete-record' },
  { id: 'templates.replace_personal', group: 'templates', surface: 'mail', verb: 'send', warning: 'templates' },
  { id: 'calendar.read', group: 'events', surface: 'pim', verb: 'read' },
  { id: 'calendar.propose', group: 'events', surface: 'pim', verb: 'send' },
  { id: 'events.write', group: 'events', surface: 'pim', verb: 'send', warning: 'calendar' },
  { id: 'events.delete', group: 'events', surface: 'pim', verb: 'delete', warning: 'delete-record' },
  { id: 'outbox.list', group: 'outbox', surface: 'mail', verb: 'read' },
  { id: 'outbox.cancel', group: 'outbox', surface: 'mail', verb: 'read' },
  { id: 'outbox.release', group: 'outbox', surface: 'mail', verb: 'send', warning: 'release', mcpOnly: true },
  { id: 'spam.list', group: 'spam', surface: 'mail', verb: 'read' },
  { id: 'spam.mark', group: 'spam', surface: 'mail', verb: 'read' },
  { id: 'spam.not_spam', group: 'spam', surface: 'mail', verb: 'read' },
  { id: 'sent.list', group: 'sent', surface: 'mail', verb: 'read' },
  { id: 'drafts.create', group: 'drafts', surface: 'mail', verb: 'send' },
  { id: 'drafts.list', group: 'drafts', surface: 'mail', verb: 'read' },
  { id: 'drafts.discard', group: 'drafts', surface: 'mail', verb: 'read' },
  { id: 'drafts.queue', group: 'drafts', surface: 'mail', verb: 'send', warning: 'share' },
  { id: 'trash.list', group: 'trash', surface: 'mail', verb: 'read' },
  { id: 'trash.move', group: 'trash', surface: 'mail', verb: 'read' },
  { id: 'trash.restore', group: 'trash', surface: 'mail', verb: 'read' },
  { id: 'trash.empty', group: 'trash', surface: 'mail', verb: 'delete', warning: 'delete-mail' },
  { id: 'folders.list', group: 'folders', surface: 'mail', verb: 'read' },
  { id: 'folders.create', group: 'folders', surface: 'mail', verb: 'read' },
  { id: 'folders.rename', group: 'folders', surface: 'mail', verb: 'read' },
  { id: 'folders.delete', group: 'folders', surface: 'mail', verb: 'delete', warning: 'delete-folder' },
  { id: 'mailbox.settings_list', group: 'settings', surface: 'mail', verb: 'read' },
  { id: 'mailbox.settings_write', group: 'settings', surface: 'mail', verb: 'send', warning: 'settings' },
  { id: 'notifications.list', group: 'notifications', surface: 'mail', verb: 'read' },
  { id: 'notifications.mark_read', group: 'notifications', surface: 'mail', verb: 'read' },
  { id: 'calendar.list', group: 'calendar', surface: 'pim', verb: 'read' },
  { id: 'tasks.read', group: 'tasks', surface: 'pim', verb: 'read' },
  { id: 'tasks.write', group: 'tasks', surface: 'pim', verb: 'send' },
  { id: 'notes.list', group: 'notes', surface: 'pim', verb: 'read' },
  { id: 'notes.write', group: 'notes', surface: 'pim', verb: 'send' },
  { id: 'keys.list', group: 'keys', surface: 'mail', verb: 'read' },
  { id: 'keys.public_list', group: 'keys', surface: 'mail', verb: 'read' },
];

export function toolScope(ids: readonly string[]): Pick<ApiKeyScope, 'read' | 'send' | 'delete' | 'mail' | 'pim'> {
  const grants = MCP_TOOLS.filter(tool => ids.includes(tool.id));
  return {
    read: grants.some(tool => tool.verb === 'read'),
    send: grants.some(tool => tool.verb === 'send'),
    delete: grants.some(tool => tool.verb === 'delete'),
    mail: grants.some(tool => tool.surface === 'mail'),
    pim: grants.some(tool => tool.surface === 'pim'),
  };
}

/** The honest `unattended_send` disclosure copy (plan §2.4 / R4 — safety-critical). */
export const UNATTENDED_SEND_DISCLOSURE =
  'By default a granted send lands in your Outbox and waits for you to confirm it in the app — ' +
  'automation cannot send on its own. Unattended send REMOVES that human-in-the-loop step so this ' +
  'key can send mail without confirmation. It additionally requires an administrator to countersign ' +
  'the key. Grant it only to automation you fully trust; a compromised unattended-send key can send ' +
  'mail as you with no prompt.';
