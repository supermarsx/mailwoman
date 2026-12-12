# Mailwoman — scoped API-key / MCP-key management (source locale: en).
#
# SPEC §20.1/§20.3, plan §3 e8. Security-explanatory copy (scope descriptions,
# the shown-once reveal warning, and the unattended-send disclosure) is
# safety-critical — translate it faithfully, never weaken it.
#
# Message ids are kebab-case and module-prefixed (apikeys-*).

# -- ApiKeys panel -----------------------------------------------------------
apikeys-panel-label = API keys
apikeys-heading = API keys
apikeys-intro = Create scoped keys for scripts and integrations. Each key is hashed at rest, shown once, and individually revocable. Grant the least scope that works.

apikeys-label = Label
apikeys-label-aria = Key label
apikeys-label-placeholder = e.g. backup script

apikeys-create = Create API key
apikeys-saved = I have saved it

apikeys-reveal-warning = Copy this secret now — it is shown once and cannot be retrieved again.
apikeys-copy = Copy
apikeys-copy-aria = Copy secret to clipboard
apikeys-copied = Copied to clipboard

apikeys-error-need-label = give the key a label so you can recognise it later
apikeys-error-create = could not create the key
apikeys-error-revoke = could not revoke the key

# -- Existing-key list -------------------------------------------------------
apikeys-existing-label = Existing keys
apikeys-existing = Existing keys
apikeys-none = No keys yet.
apikeys-created = created { $date }
apikeys-last-used = last used { $date }
apikeys-never-used = Never used
apikeys-revoked-at = revoked { $date }
apikeys-revoke = Revoke
apikeys-status-active = Active
apikeys-status-revoked = Revoked
apikeys-access-heading = API and MCP keys
apikeys-access-intro = Manage credentials for scripts, integrations, and MCP clients.
apikeys-empty-help = Create an API key for a script or integration, or an MCP key for a client that uses tools.
apikeys-no-matches = No keys match your filters.
apikeys-clear-filters = Clear filters
apikeys-search = Search keys
apikeys-filter-type = Key type
apikeys-filter-status = Key status
apikeys-filter-all = All keys
apikeys-filter-api = API keys
apikeys-filter-mcp = MCP keys
apikeys-filter-all-statuses = All statuses
apikeys-type-api = API
apikeys-type-mcp = MCP
apikeys-results = Showing { $shown } of { $total } keys · { $active } active
apikeys-column-identity = Key
apikeys-column-status = Status
apikeys-column-permissions = Permissions
apikeys-column-last-used = Last used
apikeys-column-expires = Expires
apikeys-status-expired = Expired
apikeys-status-inactive = Inactive
apikeys-no-expiry = No expiry
apikeys-date-unknown = Unknown
apikeys-tool-count =
    { $count ->
        [one] { $count } tool
       *[other] { $count } tools
    }
apikeys-unattended-approved = Unattended send approved
apikeys-list-error = Could not load your keys.
apikeys-revoke-key = Revoke: { $name }
apikeys-revoke-title = Revoke { $name }?
apikeys-revoke-detail = This key will stop working immediately. Any client using it will need a replacement key.
apikeys-revoke-success = Key revoked.

# -- Scope builder -----------------------------------------------------------
apikeys-scope-label = Scope
apikeys-capabilities = Capabilities
apikeys-cap-read = Read
apikeys-cap-send = Send
apikeys-cap-delete = Delete
apikeys-surface = Surface
apikeys-surface-mail-label = Mail
apikeys-surface-pim-label = PIM (calendar / tasks / notes / contacts)
apikeys-accounts = Accounts
apikeys-all-accounts = All accounts
apikeys-folders = Folders
apikeys-all-folders = All folders
apikeys-folder-ids = Folder ids (comma-separated)
apikeys-folder-subset-aria = Folder subset
apikeys-constraints = Constraints
apikeys-expiry = Lifetime (days)
apikeys-expiry-recommended = Use a short lifetime to limit how long a stolen key can be used.
apikeys-expiry-policy = Your administrator requires an expiry. The maximum number of days is { $days }.
apikeys-expiry-never = No expiry (not recommended)
apikeys-expiry-invalid = Enter a positive whole number of days.
apikeys-expiry-too-long = Enter a whole number of days between 1 and { $days }.
apikeys-rate-limit = Rate limit (requests/min, empty = unlimited)
apikeys-rate-limit-aria = Rate limit
apikeys-ip-allowlist = IP allowlist (CIDR/IP, comma-separated; empty = any)
apikeys-ip-allowlist-aria = IP allowlist
apikeys-ip-placeholder = 203.0.113.0/24, 198.51.100.7

# -- Scope summary (one-line human review) -----------------------------------
apikeys-verb-read = read
apikeys-verb-send = send
apikeys-verb-delete = delete
apikeys-summary-mail = mail
apikeys-summary-pim = PIM
apikeys-summary-no-verbs = no verbs
apikeys-summary-nothing = nothing
apikeys-summary-none = none
apikeys-summary-verbs-on = { $verbs } on { $surfaces }
apikeys-summary-all-accounts = all accounts
apikeys-summary-accounts = accounts: { $ids }
apikeys-summary-all-folders = all folders
apikeys-summary-folders = folders: { $ids }
apikeys-summary-expires = expires { $date }
apikeys-summary-rate = { $n } req/min
apikeys-summary-ips = IPs: { $ips }
apikeys-summary-mcp-tools = MCP tools: { $tools }
apikeys-summary-unattended = UNATTENDED send

# -- MCP keys ----------------------------------------------------------------
apikeys-mcp-panel-label = MCP keys
apikeys-mcp-heading = MCP keys
apikeys-mcp-intro = Grant an AI agent (over the Model Context Protocol) exactly the tools you choose. Mail bodies returned to the agent are labelled untrusted input. Each tool is granted individually.
apikeys-mcp-label-aria = MCP key label
apikeys-mcp-label-placeholder = e.g. assistant agent
apikeys-mcp-create = Create MCP key
apikeys-mcp-reveal-warning = Copy this secret now — it is shown once.
apikeys-mcp-error-need-label = give the MCP key a label
apikeys-mcp-error-need-tool = grant at least one tool
apikeys-mcp-error-create = could not create the MCP key

apikeys-tools = Tools
apikeys-tools-group = MCP tools
apikeys-outbox-suffix = (Outbox-gated)

apikeys-unattended-aria = Unattended send
apikeys-unattended-allow = Allow unattended send (bypass the Outbox — requires admin countersign)
apikeys-unattended-pending = Unattended send stays inactive until an administrator countersigns this key.
apikeys-unattended-disclosure = By default a granted send lands in your Outbox and waits for you to confirm it in the app — automation cannot send on its own. Unattended send REMOVES that human-in-the-loop step so this key can send mail without confirmation. It additionally requires an administrator to countersign the key. Grant it only to automation you fully trust; a compromised unattended-send key can send mail as you with no prompt.

# -- MCP tool grants (label + description shown on each checkbox) -------------
apikeys-tool-mail-search-label = Search mail
apikeys-tool-mail-search-desc = Search messages. Results are labelled untrusted input.
apikeys-tool-mail-read-label = Read mail
apikeys-tool-mail-read-desc = Read a message body. Bodies are labelled untrusted input.
apikeys-tool-folders-list-label = List folders
apikeys-tool-folders-list-desc = List mailbox folders.
apikeys-tool-drafts-create-label = Create drafts
apikeys-tool-drafts-create-desc = Create a draft message (never sent automatically).
apikeys-tool-mail-send-label = Send mail
apikeys-tool-mail-send-desc = Queue a message to the Outbox for in-app confirmation.
apikeys-tool-calendar-read-label = Read calendar
apikeys-tool-calendar-read-desc = Read calendar events.
apikeys-tool-calendar-propose-label = Propose events
apikeys-tool-calendar-propose-desc = Save a tentative event without sending invitations.
apikeys-tool-tasks-read-label = Read tasks
apikeys-tool-tasks-read-desc = Read tasks.
apikeys-tool-tasks-write-label = Write tasks
apikeys-tool-tasks-write-desc = Create or update tasks.
apikeys-tool-contacts-read-label = Read contacts
apikeys-tool-contacts-read-desc = Read contacts.
apikeys-surface-scripts-label = Manage Sieve scripts
apikeys-tools-search = Find a tool
apikeys-api-tools = API tool permissions
apikeys-api-tools-help = Discover granted tools with GET /api/v1/tools and call them with POST /api/v1/tools/ followed by the tool name. Tool grants require access to all folders.
apikeys-tools-no-matches = No tools match your search.
apikeys-tool-group-messages = Messages
apikeys-tool-group-contacts = Contacts
apikeys-tool-group-attachments = Attachments
apikeys-tool-group-templates = Templates
apikeys-tool-group-events = Events
apikeys-tool-group-outbox = Outbox
apikeys-tool-group-spam = Spam
apikeys-tool-group-sent = Sent
apikeys-tool-group-drafts = Drafts
apikeys-tool-group-trash = Trash
apikeys-tool-group-folders = User folders
apikeys-tool-group-notifications = Notifications
apikeys-tool-group-calendar = Calendar
apikeys-tool-group-tasks = Tasks
apikeys-tool-group-notes = Notes
apikeys-tool-group-keys = Keys
apikeys-tool-group-settings = Mailbox settings
apikeys-tool-sensitive = Sensitive
apikeys-tool-warning-delete-mail = Permanently deletes messages. Confirm the exact messages before allowing the client to delete them.
apikeys-tool-warning-delete-folder = Permanently deletes a folder and can remove its messages. Confirm the folder and whether to remove its contents.
apikeys-tool-warning-delete-record = Deletes an account record. Confirm the exact item first.
apikeys-tool-warning-release = Can send held email as you without further review. Requires administrator approval.
apikeys-tool-warning-share = Queues potentially private content. Confirm the recipients and what they will receive.
apikeys-tool-warning-export = Shares contact details with this client. Confirm which contacts to export.
apikeys-tool-warning-calendar = Changes calendar details. Confirm the event and attendees first.
apikeys-tool-warning-settings = Changes mailbox behavior. Confirm the preference and its new value.
apikeys-tool-warning-templates = Replaces all your personal templates. Confirm the new collection before saving.
apikeys-tool-warning-template-edit = Can overwrite a personal template. Confirm the template ID and content first.
apikeys-tool-warning-archive = Moves the message out of its current folders. Confirm the destination.
apikeys-release-disclosure = Outbox release requires unattended send and an administrator’s approval. It can transmit mail that is waiting for review.
apikeys-tool-mail-smart-archive-preview-label = Preview Smart Archive
apikeys-tool-mail-smart-archive-preview-desc = Suggest destinations from recent filing history.
apikeys-tool-mail-smart-archive-label = Apply Smart Archive
apikeys-tool-mail-smart-archive-desc = Move one message to a reviewed Smart Archive destination.
apikeys-tool-mail-forward-label = Queue a message forward
apikeys-tool-mail-forward-desc = Forward message text for review in Outbox. Original attachments are omitted.
apikeys-tool-mail-delete-label = Permanently delete email
apikeys-tool-mail-delete-desc = Delete a message by ID and remove it from all folders.
apikeys-tool-contacts-export-label = Export selected contacts
apikeys-tool-contacts-export-desc = Export named contacts as vCard or CSV.
apikeys-tool-contacts-delete-label = Delete contact
apikeys-tool-contacts-delete-desc = Delete one contact by ID.
apikeys-tool-attachments-forward-label = Queue an attachment forward
apikeys-tool-attachments-forward-desc = Forward one policy-approved attachment for review in Outbox.
apikeys-tool-templates-personal-list-label = Read personal templates
apikeys-tool-templates-personal-list-desc = Read your personal response templates.
apikeys-tool-templates-write-label = Create or edit personal template
apikeys-tool-templates-write-desc = Save a title and body for one personal response template.
apikeys-tool-templates-delete-label = Delete personal template
apikeys-tool-templates-delete-desc = Delete a personal response template by ID.
apikeys-tool-templates-replace-personal-label = Replace personal templates
apikeys-tool-templates-replace-personal-desc = Save a complete personal template collection. An empty collection clears it.
apikeys-tool-events-write-label = Create or edit event
apikeys-tool-events-write-desc = Save a calendar event without sending invitations.
apikeys-tool-events-delete-label = Delete event
apikeys-tool-events-delete-desc = Delete a calendar event or recurring series.
apikeys-tool-outbox-release-label = Release held mail
apikeys-tool-outbox-release-desc = Release an item held for review and attempt delivery.
apikeys-tool-drafts-queue-label = Queue existing draft
apikeys-tool-drafts-queue-desc = Submit a draft to Outbox for review.
apikeys-tool-trash-empty-label = Empty Trash
apikeys-tool-trash-empty-desc = Permanently delete up to 100 reviewed Trash messages per call.
apikeys-tool-folders-delete-label = Delete user folder
apikeys-tool-folders-delete-desc = Delete a user folder and optionally remove its messages.
apikeys-tool-mailbox-settings-list-label = Read mailbox settings
apikeys-tool-mailbox-settings-list-desc = Read supported mailbox preferences, their value types, and whether they can be changed.
apikeys-tool-mailbox-settings-write-label = Change mailbox settings
apikeys-tool-mailbox-settings-write-desc = Update a supported preference such as message previews, quote style, or Smart Archive behavior.
apikeys-tool-mail-mark-read-label = Mark read or unread
apikeys-tool-mail-mark-read-desc = Set the read state of one message.
apikeys-tool-mail-flag-label = Flag or unflag
apikeys-tool-mail-flag-desc = Set the flag on one message.
apikeys-tool-mail-move-label = Move message
apikeys-tool-mail-move-desc = Move one message to a mailbox by folder ID.
apikeys-tool-mail-archive-label = Archive message
apikeys-tool-mail-archive-desc = Move one message to Archive.
apikeys-tool-contacts-books-label = List address books
apikeys-tool-contacts-books-desc = List the account’s address books.
apikeys-tool-contacts-write-label = Save contact
apikeys-tool-contacts-write-desc = Create or update one contact. Supply a contact ID to update.
apikeys-tool-attachments-list-label = List attachments
apikeys-tool-attachments-list-desc = List attachment names, MIME types and sizes for a message.
apikeys-tool-attachments-download-label = Download an attachment
apikeys-tool-attachments-download-desc = Read an attachment of up to 512 KiB under the mailbox attachment policy.
apikeys-tool-templates-list-label = List templates
apikeys-tool-templates-list-desc = Read the response templates available to this account.
apikeys-tool-outbox-list-label = List pending submissions
apikeys-tool-outbox-list-desc = List pending Outbox submissions, including held mail.
apikeys-tool-outbox-cancel-label = Cancel pending submission
apikeys-tool-outbox-cancel-desc = Cancel a pending Outbox submission.
apikeys-tool-spam-list-label = List spam
apikeys-tool-spam-list-desc = List messages in the Junk folder.
apikeys-tool-spam-mark-label = Mark as spam
apikeys-tool-spam-mark-desc = Mark one message as spam and move it to Junk.
apikeys-tool-spam-not-spam-label = Mark as not spam
apikeys-tool-spam-not-spam-desc = Clear the spam mark, mark one message as not spam, and move it to Inbox.
apikeys-tool-sent-list-label = List sent messages
apikeys-tool-sent-list-desc = List messages in the Sent folder.
apikeys-tool-drafts-list-label = List drafts
apikeys-tool-drafts-list-desc = List messages in the Drafts folder.
apikeys-tool-drafts-discard-label = Discard draft
apikeys-tool-drafts-discard-desc = Move an unsent draft to Trash.
apikeys-tool-trash-list-label = List trashed messages
apikeys-tool-trash-list-desc = List messages in the Trash folder.
apikeys-tool-trash-move-label = Move to Trash
apikeys-tool-trash-move-desc = Move one message to Trash.
apikeys-tool-trash-restore-label = Restore from Trash
apikeys-tool-trash-restore-desc = Move one trashed message to Inbox.
apikeys-tool-folders-create-label = Create folder
apikeys-tool-folders-create-desc = Create a user folder. Supply a parent ID to nest it.
apikeys-tool-folders-rename-label = Rename folder
apikeys-tool-folders-rename-desc = Rename one user folder.
apikeys-tool-notifications-list-label = List notifications
apikeys-tool-notifications-list-desc = Read notifications from the account’s notification center.
apikeys-tool-notifications-mark-read-label = Mark notification as read
apikeys-tool-notifications-mark-read-desc = Set the read state of one notification.
apikeys-tool-calendar-list-label = List calendars
apikeys-tool-calendar-list-desc = List the account’s calendars.
apikeys-tool-notes-list-label = List notes
apikeys-tool-notes-list-desc = Read the account’s notes.
apikeys-tool-notes-write-label = Save note
apikeys-tool-notes-write-desc = Create or update one note. Supply a note ID to update.
apikeys-tool-keys-list-label = List key metadata
apikeys-tool-keys-list-desc = List the account’s API and MCP key labels, public prefixes, and status metadata.
apikeys-tool-keys-public-list-label = List public-key identities
apikeys-tool-keys-public-list-desc = List fingerprints and identity metadata of the account’s cryptographic keys.
