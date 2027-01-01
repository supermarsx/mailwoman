# Mailwoman — user Settings (appearance) strings (source locale: en).
# The dismissible appearance dialog: theme / density / accent / font / layout.
# (Theme and accent preset LABELS come from theme/tokens.ts, not this catalog.)

settings-title = Settings
settings-appearance = Appearance
settings-close = Close settings
# t95: the breadcrumb trail above a section (category › section › New/Edit).
settings-breadcrumb = Settings path
settings-crumb-loading = Loading name
settings-crumb-new = New
settings-crumb-edit = Edit

settings-theme = Theme
settings-density = Density
settings-accent = Accent
settings-badge-color = Unread badge colour
settings-badge-color-accent = Same as accent
settings-badge-color-accent-lighter = Lighter accent
settings-badge-color-accent-darker = Darker accent
settings-badge-color-option = { $color } badges
settings-font = Interface font
settings-layout = Layout

# Appearance cards (t47): headings and one-line descriptions.
settings-appearance-theme-card = Theme and switching
settings-appearance-theme-card-help = Pick a theme and whether it follows the system or the time of day.
settings-appearance-colours-card = Colours
settings-appearance-colours-card-help = The accent used for actions and selection, and the colour of unread counters.
settings-appearance-text-card = Text and layout
settings-appearance-text-card-help = How dense the interface is, which font it uses and how mail is laid out.

# Density options
settings-density-compact = Compact
settings-density-cozy = Cozy
settings-density-relaxed = Relaxed

# Interface-font options
settings-font-default = Default
settings-font-system = System
settings-font-serif = Serif
settings-font-mono = Mono

# Layout options
settings-layout-default = Focus
settings-layout-ribbon = Command Ribbon

## Account settings surface (t16 e15) — 2FA, sessions, signatures, identities,
## notification rules, saved searches, device preferences. Shared action labels
## first, then one block per screen.

settings-cancel = Cancel
settings-edit = Edit
settings-delete = Delete
settings-save = Save
settings-saved = Saved

# Two-factor authentication (S1)
settings-2fa-title = Two-factor authentication
settings-2fa-intro = Add a second factor to require more than a password at sign-in.
settings-2fa-policy-required = Your organization requires a second factor on this account.
settings-2fa-enabled = Enabled
settings-2fa-recovery-title = Recovery codes
settings-2fa-recovery-once = Save these now. They are shown once and cannot be retrieved again. Each code works one time.
settings-2fa-recovery-ack = I have saved these codes
settings-2fa-totp-title = Authenticator app
settings-2fa-totp-enrol = Set up an authenticator app
settings-2fa-totp-scan = Add this secret to your authenticator app, then enter the code it shows.
settings-2fa-totp-uri-link = Open in an authenticator app
settings-2fa-totp-code-label = Authenticator code
settings-2fa-totp-confirm = Confirm
settings-2fa-totp-disable = Remove authenticator
settings-2fa-passkey-title = Passkeys
settings-2fa-passkey-remove = Remove
settings-2fa-passkey-unsupported = This browser does not support passkeys.
settings-2fa-passkey-label-placeholder = Passkey name (optional)
settings-2fa-passkey-add = Add a passkey
settings-2fa-recovery-remaining = { $count } recovery { $count ->
        [one] code
       *[other] codes
    } remaining
settings-2fa-recovery-regenerate = Generate new recovery codes
settings-2fa-recovery-code-label = Recovery code
settings-2fa-error-generic = That did not work. Try again.
settings-2fa-error-code = That code did not verify.
settings-2fa-error-passkey = The passkey could not be registered.

# Two-factor challenge at sign-in (S1 web half)
settings-2fa-challenge-title = Two-factor authentication
settings-2fa-challenge-intro = Confirm your second factor to finish signing in.
settings-2fa-challenge-failed = That did not verify. Try again.
settings-2fa-challenge-use-passkey = Use a passkey
settings-2fa-challenge-method = Choose a method
settings-2fa-challenge-totp-tab = Authenticator code
settings-2fa-challenge-recovery-tab = Recovery code
settings-2fa-challenge-verify = Verify

# Active sessions (S11)
settings-sessions-title = Active sessions
settings-sessions-intro = Sessions currently signed in to this account.
settings-sessions-last-seen = Last active { $when }
settings-sessions-revoke = Sign out
settings-sessions-current = This session
settings-sessions-revoke-others = Sign out { $count } other { $count ->
        [one] session
       *[other] sessions
    }
settings-sessions-error = The session could not be changed.

# Signatures (W12)
settings-sig-title = Signatures
settings-sig-intro = Text appended to messages you send. One signature may be the default.
settings-sig-default = Default
settings-sig-new = New signature
settings-sig-create-variant = Create variant
settings-sig-error-existing = A signature with this name already exists. Choose a different name.
settings-sig-name-label = Name
settings-sig-body-label = Signature
settings-sig-default-label = Use as default
settings-sig-error-name = Give the signature a name.
settings-sig-error-generic = The signature could not be saved.
settings-sig-save-failed = The signature could not be saved. { $reason }

# Identities
settings-ident-title = Identities
settings-ident-virtual-reply = Use the delivery address for replies
settings-ident-virtual-reply-help = Use the original delivery address when reply matching finds no saved identity and the mail system confirms the address is available.
settings-ident-intro = Create identities with their own names, addresses and signatures. Sending addresses must be allowed by your mail provider or administrator.
settings-ident-new = New identity
settings-ident-name-label = Display name
settings-ident-email-label = Email address
settings-ident-replyto-label = Reply-to address (optional)
settings-ident-signature-label = Default signature
settings-ident-signature-none = None
settings-ident-signature-new = New messages
settings-ident-signature-account = Use account signature
settings-ident-signature-replies = Replies
settings-ident-signature-inherit = Use new-message signature
settings-ident-signature-unavailable = Unavailable signature: { $name }
settings-ident-signature-help = Create signature variants in Signatures, then assign one here. The same variant can be used for both.
settings-ident-error-fields = Enter a name and a valid email address.
settings-ident-error-generic = The identity could not be saved.
settings-ident-save-failed = The identity could not be saved. { $reason }

# Notification rules + quiet hours (W15)
settings-notif-title = Notifications
settings-notif-intro = Choose which new messages notify you, and when to stay quiet.
settings-notif-enabled-label = Show notifications for new mail
settings-notif-quiet-title = Quiet hours
settings-notif-quiet-enabled-label = Silence notifications during a set time
settings-notif-quiet-start = From
settings-notif-quiet-end = To
settings-notif-rules-title = Rules
settings-notif-rule-match-placeholder = Sender, mailbox, or subject contains…
settings-notif-rule-action-label = Action
settings-notif-rule-notify = Notify
settings-notif-rule-mute = Mute
settings-notif-rule-add = Add a rule
settings-notif-error = The notification settings could not be saved.

# Saved searches → search folders (W13)
settings-search-title = Saved searches
settings-search-intro = Show a saved search as a folder in your mailbox list.
settings-search-empty = You have no saved searches yet.
settings-search-as-folder = Show { $name } as a folder
settings-search-as-folder-label = Show as folder
settings-search-error = The saved search could not be changed.
settings-search-save-failed = The saved search could not be saved. { $reason }

# Keyboard shortcuts (W14)
settings-kbd-title = Keyboard shortcuts
# The preset card in Keyboard & display; the card of custom bindings keeps settings-kbd-title.
settings-kbd-preset-title = Shortcut preset
settings-kbd-intro = Choose a shortcut set. Changes apply on this device.
settings-kbd-default = Mailwoman
settings-kbd-gmail = Gmail
settings-kbd-outlook = Outlook
settings-kbd-vim = Vim
settings-kbd-off = Off (no shortcuts)
settings-kbd-action-compose = Compose
settings-kbd-action-archive = Archive
settings-kbd-action-reply = Reply
settings-kbd-action-next = Next message
settings-kbd-action-previous = Previous message
settings-kbd-action-search = Search

# Offline cache (W16)
settings-offline-title = Offline cache
settings-offline-intro = How much mail to keep on this device for offline use, and how to reclaim space.
settings-offline-budget-label = Cache budget (MB)
settings-offline-retention-label = Keep for (days)
settings-offline-strategy-label = When the budget is reached
settings-offline-lru = Remove least recently used
settings-offline-oldest = Remove oldest first
settings-offline-manual = Only when I clear it
settings-offline-purge = Clear the offline cache now

# Interface direction (W20)
settings-dir-title = Interface direction
settings-dir-intro = Follow the language, or force a direction. Right-to-left mirrors the layout.
settings-dir-auto = Automatic
settings-dir-ltr = Left to right
settings-dir-rtl = Right to left
settings-dir-preview-title = Preview
settings-dir-preview-body = This text mirrors when the direction is right to left.
settings-editor-discard-title = Discard unsaved changes?
settings-editor-discard-detail = Your changes have not been saved. Keep editing or discard this draft to leave the editor.
settings-editor-keep = Keep editing
settings-editor-discard = Discard changes
settings-editor-missing = This item no longer exists. Return to the list and choose another item.
settings-editor-back = Back to list
settings-sig-edit-title = Edit signature
settings-ident-edit-title = Edit identity

settings-sections = Settings sections
# t66: category headings in the Settings navigation.
settings-category-account = Account
settings-category-mail = Mail
settings-category-interface = Interface
settings-category-integrations = Integrations
settings-category-about = About
settings-nav-preferences = Keyboard and display
settings-nav-rules = Mail rules
settings-nav-access = API access
settings-nav-metadata = Server information

settings-folders-title = Folders and sidebar
settings-folders-help = Pin folders above the others, choose an icon, and drag or use the move buttons to arrange folders within each group. These choices sync with this account and do not move messages or rename folders.
settings-folders-pin = Pin { $name }
settings-folders-icon = Icon for { $name }
settings-folders-automatic = Automatic folder role
settings-folders-drag = Drag { $name } to reorder
settings-folders-up = Move { $name } up
settings-folders-down = Move { $name } down
settings-folders-sync-idle = Sign in to synchronize folder preferences.
settings-folders-sync-loading = Loading account preferences…
settings-folders-sync-saving = Saving account preferences…
settings-folders-sync-synced = Preferences synchronized with this account.
settings-folders-sync-error = Preferences could not be synchronized. Your changes remain in this session and will retry when the connection returns.
settings-folder-icon-folder = Folder
settings-folder-icon-star = Star
settings-folder-icon-flag = Flag
settings-folder-icon-tag = Tag
settings-folder-icon-clock = Clock
settings-folder-icon-calendar = Calendar
settings-folder-icon-file = Document
settings-folder-icon-image = Image
settings-folder-icon-lock = Lock
settings-folder-icon-users = People
settings-folder-icon-archive = Archive
settings-folder-icon-mail = Envelope
settings-folder-icon-attachment = Attachment
settings-folder-icon-check = Check mark
settings-folder-icon-alert = Alert

settings-search-new = New search folder
settings-search-editor = Search folder
settings-search-editor-help = Messages must match all conditions. Leave a condition empty to ignore it. Search folders show matching messages without moving or copying them.
settings-search-name = Folder name
settings-search-name-required = Enter a name for this search folder.
settings-search-invalid = This saved search has an invalid filter. It cannot be edited safely.
settings-search-saved = Saved search folder “{ $name }”.
settings-search-field-text = Search all message text
settings-search-field-from = Sender contains
settings-search-field-to = Recipient contains
settings-search-field-subject = Subject contains
settings-search-field-body = Message body contains
settings-search-field-filename = Attachment filename contains
settings-search-field-inMailbox = Limit to mailbox identifier (optional)
settings-search-field-after = Received after (UTC date and time)
settings-search-field-before = Received before (UTC date and time)
settings-search-attachment = Attachments
settings-search-any = Any message
settings-search-with-attachments = With attachments
settings-search-without-attachments = Without attachments
settings-search-unread = Unread messages only
settings-search-flagged = Flagged messages only

settings-sessions-search = Search account, device, IP or linked origin
settings-sessions-account = Account
settings-sessions-device = Device and client
settings-sessions-location = IP and last known country
settings-sessions-location-unavailable = Country unavailable
settings-sessions-activity = Activity
settings-sessions-actions = Actions
settings-sessions-revoke-device = Sign out { $device }

settings-font-inter = Inter
settings-font-manrope = Manrope
settings-font-noto-sans-light = Noto Sans Light
settings-font-roboto = Roboto
settings-font-open-sans = Open Sans
settings-font-jost = Jost

settings-compose-title = Composing and replies
settings-quote-style = Reply and forward header style
settings-quote-classic = Classic quoted reply
settings-quote-outlook = Outlook-style header
settings-quote-gmail = Gmail-style header
settings-quote-apple-mail = Apple Mail-style header
settings-quote-thunderbird = Thunderbird-style header
settings-quote-help = Choose how the original message is introduced in new replies and forwards. Existing drafts keep their text.
settings-external-warning = External recipient warnings
settings-external-off = Off
settings-external-warn = Show a warning
settings-external-confirm = Require confirmation before sending
settings-external-help = Check To, Cc and Bcc against the selected identity's domain and the trusted domain list. This protects sends from this composer; it is not a server delivery rule.
settings-trusted-domains = Trusted recipient domains
settings-trusted-domains-help = Enter up to 100 exact domains, one per line. Subdomains must be listed separately. The sending identity's own domain is always trusted. URLs, email addresses and wildcards are not accepted.
settings-trusted-domains-invalid = Enter up to 100 valid domain names, without URLs, email addresses or wildcards.
settings-trusted-domains-save = Save trusted domains

settings-shortcuts-enabled = Enable application shortcuts
settings-shortcuts-action = Action
settings-shortcuts-binding = Binding
settings-shortcuts-edit = Edit shortcut
settings-shortcuts-edit-action = Edit { $action } shortcut
settings-shortcuts-help = Use inherit for your selected preset, disabled for no shortcut, or a chord such as Ctrl+Shift+K. Ctrl means Cmd on macOS. Conflicting bindings are inactive. Typing fields and dialogs keep their usual keys; browser-reserved combinations may be unavailable.
settings-shortcuts-invalid = Enter inherit, disabled, or a valid single key with optional Ctrl, Alt and Shift modifiers.
settings-shortcuts-conflict = Two actions use the same shortcut. Change one binding; conflicting shortcuts will not run.
settings-shortcuts-discard = Discard the unsaved shortcut change?
settings-shortcuts-save = Save shortcut
settings-shortcuts-back = Back to shortcuts
settings-shortcuts-off = Your Off preset disables every shortcut, including custom bindings. Choose another preset in Preferences to use these bindings.
settings-kbd-action-replyAll = Reply all
settings-kbd-action-forward = Forward
settings-kbd-action-refresh = Refresh messages
settings-kbd-action-settings = Open settings
settings-kbd-action-trash = Move to trash
settings-kbd-action-markRead = Mark read
settings-kbd-action-markUnread = Mark unread
settings-kbd-action-spam = Mark as spam
settings-kbd-action-zoomIn = Zoom message in
settings-kbd-action-zoomOut = Zoom message out
settings-kbd-action-zoomReset = Reset message zoom
settings-kbd-action-renameFolder = Rename folder
settings-kbd-action-openInTab = Open message in its own tab
settings-kbd-action-closeTab = Close current workspace tab
settings-kbd-action-closeOtherTabs = Close other workspace tabs
settings-kbd-action-closeAllTabs = Close all workspace tabs

settings-notif-device-title = Permission on this device
settings-notif-device-help = Your notification preferences follow your account. Browser permission belongs to this device; Mailwoman asks only when you choose to allow it.
settings-notif-ask-permission = Offer notification permission on new devices
settings-notif-ask-permission-help = Show a permission prompt when this device has not allowed or blocked notifications. Enabled by default; this preference saves immediately.
settings-notif-permission-default = Browser permission has not been requested.
settings-notif-permission-granted = Browser notifications are allowed on this device.
settings-notif-permission-denied = Notifications are blocked. Change this site's permission in your browser settings to allow them.
settings-notif-permission-unsupported = This browser does not support system notifications here.
settings-notif-permission-request = Allow notifications on this device
settings-notif-permission-error = The browser could not request notification permission.
settings-notif-timezone = Quiet-hours time zone (IANA)
settings-notif-timezone-device = Use this device's time zone

settings-permissions-background-title = Background notifications on this browser
settings-permissions-background-help = Enable notifications for new mail, then register this browser. It may ask for notification permission.
settings-permissions-push-unsupported = Background Web Push is unavailable in this browser.
settings-permissions-push-registered = This browser is registered for background notifications for this account.
settings-permissions-push-unregistered = This browser has no push subscription.
settings-permissions-push-register = Register background notifications
settings-permissions-push-remove = Remove for this account
settings-permissions-push-policy = Your administrator does not allow background push notifications.
settings-permissions-storage-title = Browser storage
settings-permissions-storage-help = Persistent storage protects this site's local data from automatic eviction when the browser grants it. This is device-local and does not change server retention. You can clear site data in browser settings; unsent offline changes may be lost.
settings-permissions-storage-unsupported = Persistent storage requests are unavailable in this browser.
settings-permissions-storage-persistent = The browser has granted persistent storage for this site.
settings-permissions-storage-evictable = The browser may automatically evict this site's local data.
settings-permissions-storage-usage = Current site storage: { $mib } MiB.
settings-permissions-storage-request = Request persistent storage
settings-permissions-storage-policy = Your administrator does not allow persistent-storage requests.
settings-permissions-error = The browser action could not be completed. Check the saved account settings and this site's browser permissions.

settings-notif-background-rules = Content rules are evaluated while Mailwoman is open. Background system notifications are suppressed while any content rules are configured, because an opaque background wake does not contain message details.

settings-nav-regional = Regional settings
settings-time-title = Time zones
settings-time-help = Choose how message times appear and an optional comparison zone for scheduling. Locations are never inferred from email addresses.
settings-time-displayZone = Display time zone
settings-time-displayZone-help = Search for a city, region or UTC offset. Use the browser time zone to follow this device.
settings-time-comparisonZone = Comparison time zone
settings-time-comparisonZone-help = Optionally choose a second time zone to compare local times while scheduling.
settings-time-helpers = Show time zone helpers
settings-time-save = Save time zone
settings-time-invalid = Enter a valid IANA time zone. Use local only for the display zone, or leave the comparison zone empty.
settings-time-discard = Discard unsaved time zone changes?

settings-folders-name = Folder
settings-folders-actions = Actions
settings-folders-edit = Edit { $name } appearance
settings-folders-icon-help = Choose one of fifty themed icons, or keep automatic selection based on the folder's purpose. This follows your account and does not rename the mailbox.
settings-folders-save = Save folder appearance
settings-folders-back = Back to folders
settings-folders-discard = Discard unsaved folder appearance changes?
settings-folder-labels = Folder labels
settings-folder-labels-help = Organize this folder with up to 32 account labels. This does not label or move messages inside it. Manage label names and colours in Labels.

settings-folders-leave-pending = These changes are still queued for synchronization. Leave this editor?
settings-folders-retry = Retry saving
settings-folder-role-title = Special folders
settings-folder-role-help = Choose the real folder used for each mail role. Automatic uses server discovery. Use administrator default removes your override. Conflicting or missing destinations disable that role instead of choosing another folder.
settings-folder-role-auto = Automatic discovery
settings-folder-role-inherit = Use administrator default
settings-folder-role-path = Configured path: { $path }
settings-folder-role-missing = Configured folder is unavailable
settings-folder-role-conflict = This destination is missing or conflicts with another role. That role is unavailable until the mapping is corrected.
settings-folder-role-refresh-error = Saved, but the folder list could not refresh. Refresh folders before using the new mapping.
settings-folder-role-unsupported = These overrides require native mail folders. Upstream JMAP accounts keep their server's folder roles.
settings-folder-role-inbox = Inbox
settings-folder-role-drafts = Drafts
settings-folder-role-sent = Sent mail
settings-folder-role-trash = Trash
settings-folder-role-junk = Junk and spam
settings-folder-role-archive = Archive

settings-sessions-select = Select
settings-sessions-select-device = Select session for { $device }
settings-sessions-select-visible = Select all visible other sessions
settings-sessions-current-protected = This session stays signed in and cannot be selected here. Use Sign out to end it.
settings-sessions-selected-title = Sign out selected sessions ({ $count })
settings-sessions-selected-confirm = End only the selected other sessions. This session stays signed in. Failed or skipped requests will be reported without automatic retries.
settings-sessions-selected-action = Sign out selected sessions
settings-sessions-cancel = Cancel
settings-sessions-selected-result = Signed out: { $revoked }. Already ended: { $unchanged }. Could not confirm: { $failed }. Not attempted: { $skipped }.
settings-sessions-refresh-failed = The session list could not be refreshed. Reload it before selecting more sessions.
settings-sig-format = Signature format
settings-sig-format-plain = Plain text
settings-sig-format-html = Rich text (HTML)
settings-sig-html-help = HTML is limited to 2 MiB and sanitized before saving and sending. Remote images and active content are removed.
settings-sig-html-source = Edit HTML source
settings-sig-editor-loading = Loading signature editor…
settings-sig-rich-body = Rich signature
settings-sig-plain-alternative = Plain-text alternative
settings-sig-plain-help = Plain messages use this text. Rich edits update it until you customize it; HTML source edits preserve your alternative.
settings-sig-account-changed = Your signed-in account changed. Reopen this signature in the correct account.
settings-sig-image-type = { $name } is not a PNG, JPEG, GIF or WebP image.
settings-sig-image-size = { $name } does not fit: a signature's HTML, images included, is limited to 2 MiB.
settings-sig-too-large = This signature is over 2 MiB of HTML. Remove an image or some formatting.
settings-sig-images-help = Images are stored in the signature and sent as inline images of each message.
settings-sig-image-filenames = Embedded image filenames
settings-sig-image-filename = Filename for image { $number }

settings-folder-icon-inbox = Inbox
settings-folder-icon-sent = Sent
settings-folder-icon-edit = Edit
settings-folder-icon-delete = Delete
settings-folder-icon-spam = Spam
settings-folder-icon-search = Search
settings-folder-icon-pin = Pin
settings-folder-icon-link = Link
settings-folder-icon-shield = Shield
settings-folder-icon-unlock = Unlock
settings-folder-icon-fileAudio = Audio
settings-folder-icon-fileVideo = Video
settings-folder-icon-filePdf = PDF
settings-folder-icon-fileCode = Code
settings-folder-icon-print = Print
settings-folder-icon-download = Download
settings-folder-icon-preferences = Preferences
settings-folder-icon-dashboard = Dashboard
settings-folder-icon-analytics = Analytics
settings-folder-icon-nextcloud = Cloud files
settings-folder-icon-domains = Domains
settings-folder-icon-twofactor = Authentication
settings-folder-icon-assistant = Assistant
settings-folder-icon-integrations = Integrations
settings-folder-icon-logs = Logs
settings-folder-icon-home = Home
settings-folder-icon-briefcase = Briefcase
settings-folder-icon-heart = Heart
settings-folder-icon-shopping = Shopping
settings-folder-icon-education = Education
settings-folder-icon-travel = Travel
settings-folder-icon-coffee = Coffee
settings-folder-icon-gift = Gift
settings-folder-icon-bank = Bank
settings-folder-icon-book = Book

settings-nav-keyboard-display = Keyboard & display

settings-2fa-passkey-policy-disabled = Your administrator has disabled passkey sign-in and enrollment for this account. Existing credentials remain listed so you can manage or remove them.

settings-mail-interactions = Message selection and moving
settings-mail-modifier-selection = Select messages with modifier keys
settings-mail-modifier-selection-help = Ctrl or Command toggles separate messages. Shift selects a range, and Shift with arrow keys extends it. The visible selection button remains available when this is off.
settings-mail-drag-folder = Drag messages to folders
settings-mail-drag-folder-help = Drag a selected message to move the selection, or an unselected message to move just that message. Only folders in this account are accepted. Touch and keyboard users can use the selection toolbar instead.
settings-search-sections = Search settings
settings-search-results = Search results
settings-search-no-results = No matching settings.
settings-search-result-count = { $count ->
    [one] { $count } result
   *[other] { $count } results
    }
settings-search-back = Back to settings
settings-time-local = Local device time zone
settings-time-none = No comparison time zone

settings-folder-counts = Folder counts
settings-folder-counts-none = Hide counts
settings-folder-counts-unread = Unread messages
settings-folder-counts-total = Total messages
settings-folder-counts-both = Unread and total messages
settings-folder-counts-unreadIfAny = Unread messages, only when there are any
settings-folder-count-scope = Folders with counts
settings-folder-count-scope-all = All folders
settings-folder-count-scope-main = Main folders only
settings-folder-count-scope-help = Main folders are Inbox, Drafts, Sent, Archive, Junk, Trash, Outbox and other special-use folders. Custom folders and their subfolders show no count.
settings-account-unread-badge = Show unread count next to the mailbox name
settings-folder-counts-compact = Smaller badges outside Inbox
settings-focused-inbox = Focused inbox
settings-focused-inbox-help = Split Inbox into Focused and Other tabs above the list. Messages from newsletters and automated senders go to Other. Other folders and search results show every message.
settings-focused-senders-title = Manage Focused senders
settings-focused-senders-help = Senders you chose to always move to Focused or Other. Remove one to let the automatic sorting decide again.
settings-focused-senders-empty = No senders yet. Use Always move to Focused or Always move to Other on a message.
settings-focused-senders-to-focused = Always Focused
settings-focused-senders-to-other = Always Other
settings-focused-senders-remove = Remove
settings-focused-senders-remove-label = Remove { $sender }
settings-focused-senders-remove-failed = The sender could not be removed. Try again.
settings-folder-counts-reset = Inherit folder counts
settings-folder-counts-reset-size = Inherit badge size
settings-mail-resume-tabs = Resume my open tabs
settings-mail-resume-tabs-help = Restore account-owned tab references after reopening Mailwoman. Message bodies and attachment URLs are not saved in the workspace record.
settings-mail-features = Mail features
settings-mail-feature-allowSend = Allow sending messages
settings-mail-feature-allowSend-help = When off, Send and its shortcut are disabled. Drafts can still be saved.
settings-mail-feature-allowReply = Allow reply and reply all
settings-mail-feature-allowReply-help = When off, the Reply and Reply all actions and their shortcuts are not offered.
settings-mail-feature-allowForward = Allow forwarding
settings-mail-feature-allowForward-help = When off, the Forward actions and their shortcut are not offered.
settings-mail-feature-allowDownload = Allow downloading messages and attachments
settings-mail-feature-allowDownload-help = When off, message and attachment downloads are not offered.
settings-mail-feature-allowPrint = Allow printing
settings-mail-feature-allowPrint-help = When off, the Print action is not offered.
settings-mail-feature-showSpam = Show the Spam folder
settings-mail-feature-showSpam-help = When off, the Spam folder and messages marked as spam are hidden from the folder list and from search results. Nothing is deleted.
settings-mail-feature-showAuthStatus = Show sender authentication results
settings-mail-feature-showAuthStatus-help = Show the SPF, DKIM and DMARC results of a message in the reader.
settings-mail-feature-closeOnDelete = Close a message when it is deleted
settings-mail-feature-closeOnDelete-help = Close the open message, tab or window when that message is deleted or moved to Trash.
settings-row-actions-mode = Message list quick actions
settings-row-actions-mode-open = Always open
settings-row-actions-mode-hover = Show on hover
settings-row-actions-mode-click = Show on click
settings-row-actions-mode-off = Off
settings-row-actions-mode-help = How the quick actions on each message row appear. On hover shows three controls and a More button; on click shows one button that opens them; on touch screens hover behaves like click. Off removes them from the rows (the context menu and toolbar still have every action).
settings-mail-feature-showGoToTop = Show a Go to top button in the message list
settings-mail-feature-showGoToTop-help = Adds a button that scrolls the message list back to the first message. Off by default.
settings-mail-feature-showCreateFolderButton = Show a Create folder button next to Compose
settings-mail-feature-showCreateFolderButton-help = Adds an icon-only button in the sidebar that creates a folder. Off by default.
settings-mail-feature-showRibbonCompose = Show Compose on the ribbon
settings-mail-feature-showRibbonCompose-help = Adds a Compose button to the Home tab in ribbon layout.

settings-draft-save = Account drafts
settings-draft-save-help = Save to your account’s Drafts folder for access on another device. Saving is quiet; only failures show a notification. Unsupported accounts and protected decrypted content are never silently uploaded.
settings-draft-save-mode = Save automatically
settings-draft-save-empty = Save empty drafts
settings-draft-save-empty-help = Automatically keep blank drafts and drafts that contain only a signature.
settings-draft-realtime = After a typing pause
settings-draft-periodic = At regular intervals
settings-draft-manual = Only when I choose Save
settings-draft-debounce = Typing pause (milliseconds)
settings-draft-interval = Save interval (seconds)
settings-permissions-push-other-registration = This browser subscription belongs to another account group. Reset notification permission in your browser’s site settings, then register again.

settings-show-from = Show From when composing
settings-show-from-help = Start with the From field visible. You can also show it for one message from the ribbon. Only authorized sending addresses are accepted.
settings-sessions-table = Active sessions table
settings-folders-table = Folder list
settings-kbd-reference = View preset bindings
settings-kbd-reference-help = Preset reference only. Custom bindings and administrator policy can change the active shortcuts.
settings-sessions-client-details = Client details
settings-sessions-linked-line = Linked mailbox access · from { $origin }
settings-sessions-linked-line-hidden = Linked mailbox access
settings-sessions-linked-removed = Unknown (removed account)
settings-sessions-linked-details = Link details
settings-sessions-linked-origin = Comes from
settings-sessions-linked-target = Mailbox opened
settings-sessions-linked-kind = Link type
settings-sessions-linked-kind-linked = Linked mailbox
settings-sessions-linked-created = Link created
settings-sessions-linked-last-used = Last used
settings-sessions-linked-revoke = Revoke link access
settings-sessions-linked-revoke-label = Revoke link access for { $mailbox }
settings-sessions-origin-setting = Show where linked mailbox access comes from
settings-sessions-origin-help = Controls how this table names the account a linked mailbox session comes from. Only you see it, in your own sessions.
settings-sessions-origin-full = Full address
settings-sessions-origin-masked-local-part = Address with the first part masked
settings-sessions-origin-hidden = Hidden

# t39-e6: administrator passkey policy
settings-2fa-passkey-rules = Your organization accepts only passkeys that:
settings-2fa-passkey-rule-platform = are stored on this device (Windows Hello, Touch ID, Android screen lock)
settings-2fa-passkey-rule-cross-platform = are on a security key or a phone
settings-2fa-passkey-rule-user-verification = check your PIN, fingerprint or face
settings-2fa-passkey-rule-resident-key = are stored on the authenticator (discoverable)
settings-2fa-passkey-gap-allowed = Added before the current policy and does not meet it. It still works; add a new passkey and remove this one.
settings-2fa-passkey-gap-refused = Does not meet the current policy and is no longer accepted for sign-in. Add a new passkey and remove this one.
settings-2fa-passkey-browser-refused-policy = Your browser found no authenticator that meets your organization's passkey policy, or the request was cancelled.
settings-2fa-policy-user-verification = Your organization requires a passkey that checks your PIN, fingerprint or face. This authenticator did not verify you.
settings-2fa-policy-platform = Your organization only accepts passkeys stored on this device (such as Windows Hello, Touch ID or Android screen lock). Security keys and phones are not accepted.
settings-2fa-policy-cross-platform = Your organization only accepts security keys or phone passkeys. Passkeys stored on this device are not accepted.
settings-2fa-policy-attachment-unknown = Your browser did not say what kind of authenticator this is, so it cannot be checked against your organization's passkey policy. Try another browser.
settings-2fa-policy-resident-key = Your organization requires a passkey that is stored on the authenticator. This authenticator did not store one.
settings-2fa-policy-legacy = This passkey was added before your organization's current passkey policy and no longer meets it. Sign in with another factor or a recovery code, then add a new passkey.
settings-2fa-policy-last-factor-blocked = Your organization does not allow removing your last second factor. Add another sign-in method first.
settings-2fa-policy-last-factor-required = Your organization requires two-factor authentication. Add another sign-in method before removing this one.
settings-2fa-last-factor-hint = Add another sign-in method first.
settings-2fa-last-factor-tooltip = Add another sign-in method first. Your organization requires at least one passkey or authenticator app on your account.
settings-2fa-challenge-passkey-not-used = The passkey was not used: the request was cancelled or timed out, or this authenticator cannot do what your organization requires (such as a PIN, fingerprint or face check). Try again, or use another method.
settings-folders-hidden-help = Hidden folders and their subfolders stay out of the sidebar. They are not deleted or access-restricted. Show a subfolder here to also show its hidden parents. Inbox always remains available.
settings-folders-collapse-user = Collapse user folders in the sidebar
settings-folders-collapse-user-help = Folders you created stay folded under the User folders heading until you open it.
settings-folders-show = Show { $name } in sidebar
settings-folders-hide = Hide { $name } from sidebar
settings-folders-show-short = Show
settings-folders-hide-short = Hide
settings-folders-search = Search folders
settings-folders-select = Select folder: { $name }
settings-folders-selected = Selected folders: { $count }
settings-folders-select-visible = Select visible
settings-folders-select-all = Select all folders
settings-folders-clear = Clear selection
settings-folders-pin-selected = Pin selected
settings-folders-unpin-selected = Unpin selected
settings-folders-show-selected = Show selected
settings-folders-hide-selected = Hide selected
settings-folders-visible = Shown
settings-folders-hidden = Hidden
settings-folders-pinned = Pinned
settings-folders-location = Location
settings-folders-counts = { $unread } unread / { $total } total
settings-folders-more = More actions for { $name }
settings-folders-empty = No folders match your search.
settings-folders-root = Top level
settings-folders-order-help = Drag folders to reorder them in the sidebar. Pinned folders stay together.

cache-title = Mail cache and preloading
cache-help = Keep recently visited folders and messages in this tab’s memory. Cached content refreshes in the background. Closing the tab or signing out clears it. Preloading never marks mail read or loads remote images.
cache-enabled = Enable session cache
cache-mailboxes = Cache folder message lists
cache-messages = Cache opened messages
cache-freshSeconds = Freshness interval (seconds)
cache-maxAgeSeconds = Maximum cached age (seconds)
cache-maxEntries = Maximum cached entries
cache-maxBytes = Memory budget (bytes)
cache-prefetchEnabled = Enable speculative preloading
cache-hoverEnabled = Preload when pointing at a folder
cache-focusEnabled = Preload when a folder receives keyboard focus
cache-dwellMs = Pointer and focus delay (milliseconds)
cache-idleEnabled = Preload folders while idle
cache-idleDelayMs = Idle delay (milliseconds)
cache-maxConcurrency = Maximum simultaneous preloads
cache-maxQueued = Maximum queued preloads
cache-preloadMessages = Allow speculative message bodies
smart-archive-title = Smart Archive
smart-archive-help = File messages where related mail is already stored. Disabled by default. Ordinary Archive remains available in context menus. Smart moves support Undo; no scheduled rules are created.
smart-archive-enabled = Enable Smart Archive
smart-archive-enabled-help = Show Smart Archive in context menus and quick actions. Its submenu contains matching strategies only. Off by default.
smart-archive-replaceArchive = Replace the main Archive action
smart-archive-replaceArchive-help = Use Smart Archive for the Archive shortcut, toolbar and bulk action. Off by default. Context menus still offer ordinary Archive. Enabling this has no effect until Smart Archive is enabled.
smart-archive-strategy = Preferred matching strategy
smart-archive-strategy-help = Choose how the Smart Archive quick action finds related messages. Context menus also offer every strategy individually.
smart-archive-option-strategy-sender = Folder of the latest email from this sender
smart-archive-option-strategy-domain = Folder of the latest email from this sender domain
smart-archive-option-strategy-conversation = Folder of the latest email in this conversation
smart-archive-option-strategy-sender-frequency = Folder used most often for this sender
smart-archive-multipleFolders = When several folders match
smart-archive-multipleFolders-help = Ask which folder to use, or automatically choose the most recent or most frequently used folder.
smart-archive-option-multipleFolders-ask = Ask me to choose
smart-archive-option-multipleFolders-latest = Use the most recent folder
smart-archive-option-multipleFolders-most-used = Use the most frequently used folder
smart-archive-confirmation = Confirmation popups
smart-archive-confirmation-help = Control destination previews. Required folder choices always ask, even when confirmations are off. Cancelling moves nothing.
smart-archive-option-confirmation-always = Always preview destinations
smart-archive-option-confirmation-when-needed = Preview fallbacks and multiple destination groups
smart-archive-option-confirmation-never = No extra confirmation
smart-archive-fallback = When no related filed messages are found
smart-archive-fallback-help = Use the ordinary Archive folder, choose another eligible folder, or skip the message. Skipped messages stay where they are.
smart-archive-option-fallback-archive = Use the Archive folder
smart-archive-option-fallback-choose = Ask me to choose a folder
smart-archive-option-fallback-cancel = Skip the message
smart-archive-historyLimit = Maximum history messages per folder
smart-archive-historyLimit-help = Inspect up to 10–100,000 recent history records in each eligible folder, independently. Default: 1,000 per folder. Only metadata is fetched; incomplete scans are clearly identified.
smart-archive-includeSubdomains = Include sender subdomains
smart-archive-includeSubdomains-help = For domain matching, example.com can also match senders at team.example.com. Off by default; unrelated domains never match.
smart-archive-excludedFolders = Folders excluded from suggestions
smart-archive-excludedFolders-help = Add exclusions as id:folder-id or role:name, one per line. All default folders, including Archive, are always excluded from matching and folder suggestions, along with the message's current folders, search folders and non-writable folders. Ordinary Archive is available only as the separately configured fallback; role:archive also excludes that fallback.
cache-excludedFolders = Folders excluded from preloading
cache-exclusions-help = One rule per line: role:trash, role:junk, role:inbox, role:drafts, role:sent, role:archive, or id: followed by an exact folder ID.
cache-refreshOnOpen = Refresh cached content when opening
cache-clear = Clear cached mail now
settings-compose-window = Open new messages in
settings-compose-office-shortcuts = Use Office-style formatting shortcuts
settings-compose-office-shortcuts-help = Use keyboard shortcuts such as Ctrl+B, Ctrl+I and Ctrl+U in rich text.
settings-compose-letter-layout = Use letter layout by default
settings-compose-letter-layout-help = Center new rich text messages in a table that fits smaller screens. Plain text stays unchanged.
settings-compose-letter-width = Maximum letter width (px)
settings-compose-letter-width-help = Choose a width from 320 to 960 pixels. The default is 600.
settings-compose-formatting-context-menu = Show formatting on right-click
settings-compose-formatting-context-menu-help = Open text editing and formatting actions from the composer context menu.
settings-compose-auto-pairs = Complete paired punctuation
settings-compose-auto-pairs-help = Automatically close quotes, parentheses, brackets and braces as you type.
settings-compose-continue-lists = Continue lists on Enter
settings-compose-continue-lists-help = Start the next list item when you press Enter.
settings-compose-focus-on-typing = Focus on the message while typing
settings-compose-focus-on-typing-help = Hide the composer headers and workspace controls while you write. Scroll up to bring them back.
settings-compose-writing-background = Writing background
settings-compose-writing-background-help = Choose the background you see while writing a draft.
settings-compose-writing-background-theme = Follow theme
settings-compose-writing-background-light = Light
settings-compose-writing-background-dark = Dark
settings-compose-window-tab = A workspace tab
settings-compose-window-new = A new window
settings-compose-window-help = If your browser blocks a new window, the composer opens in a workspace tab.
settings-compose-read-receipt = Always request read receipts
settings-compose-delivery-receipt = Always request delivery receipts
settings-compose-reply-copy = Save a copy of replies in the original folder
settings-compose-receipts-help = Receipts are requests. The recipient or their mail server may decline or ignore them.
settings-compose-forward = Default forwarding format
settings-compose-forward-inline = Inline message text
settings-compose-forward-attachment = Original message as an .eml attachment
settings-compose-saving = Saving compose preference…
settings-compose-saved = Compose preference saved
settings-ident-organization = Organization
settings-ident-auto-bcc = Automatically Bcc
settings-ident-auto-bcc-help = Add up to 20 addresses to Bcc when sending from this identity. Separate addresses with commas.
settings-ident-pgp-key = OpenPGP key
settings-ident-pgp-none = Use the default key
settings-ident-pgp-unavailable = Saved key unavailable — choose another key
settings-ident-pgp-help = Choose one of your existing OpenPGP signing keys. Private key material stays in your key vault.
settings-ident-error-optional = Check the Reply-To and automatic Bcc addresses, organization and selected key.
settings-compose-open-tracking = Record message opens by default
settings-compose-open-tracking-help = Adds a tracking image to eligible formatted messages. Opens depend on the recipient loading images and do not prove the message was read. Your administrator can disable tracking or lock this default.
settings-compose-open-tracking-inherit = Use inherited tracking default

settings-reply-images = Images in replies and forwards
settings-reply-images-ask = Ask each time
settings-reply-images-allow = Always include
settings-reply-images-trusted = Include for trusted sender domains, ask otherwise
settings-reply-images-deny = Never include
settings-reply-images-help = Choose whether a reply or forward carries the original message's images. Included images are copied into the draft as attachments.
settings-reply-image-domains = Trusted image sender domains
settings-reply-image-domains-help = Enter up to 200 exact sender domains, one per line. Used when the choice above is trusted domains.
settings-reply-image-domains-save = Save trusted image domains

settings-ident-group-basics = Basics
settings-ident-group-replies = Reply handling
settings-ident-group-signature = Signature
settings-ident-group-sending = Sending options
settings-ident-name-required = Enter a display name.
settings-ident-email-invalid = Enter a valid email address, such as name@example.org.
settings-ident-email-duplicate = You already have an identity with this address.
settings-ident-replyto-invalid = Enter a valid email address or leave this empty.
settings-ident-replyto-help = Replies to messages sent from this identity go to this address instead of the sender address.
settings-ident-bcc-invalid = Check the Bcc list: use valid addresses separated by commas, at most 20.
settings-ident-delete-title = Delete the identity { $email }?
settings-ident-delete-body = You will no longer be able to send from this identity. Drafts and sent messages are not affected.
settings-ident-empty = You have no identities yet. Add one to choose its name, address and signature when you write.
settings-sig-delete-title = Delete the signature { $name }?
settings-sig-delete-body = Identities that use it fall back to the account signature. Messages already sent are not affected.
settings-sig-deleted = Signature deleted.
settings-reply-from = Reply from
settings-reply-from-match = The address the message was sent to
settings-reply-from-default = Always my default identity
settings-reply-from-ask = Ask me when several identities match
settings-reply-from-keep = Keep the identity already selected
settings-reply-from-help = When you reply or forward, choose which identity is used. If no identity matches the address the message was sent to, your default identity is used. Plus addresses such as name+tag@example.org match name@example.org.
settings-reply-all-exclude-own = Exclude my addresses from Reply All
settings-reply-all-exclude-own-help = Leave out this mailbox address, its saved sending identities, and their plus aliases when replying to everyone.
settings-reply-from-headers = Headers that choose the identity
settings-reply-from-headers-help = One header name per line, tried in this order: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc. A header left out is not read.
settings-reply-from-headers-invalid = Use only these names, one per line: Delivered-To, X-Original-To, Envelope-To, X-Forwarded-To, Resent-To, To, Cc.
settings-reply-from-headers-save = Save header order

# Identities: default sender and variants
settings-ident-default-badge = Default
settings-ident-make-default = Make default
settings-ident-default-set = { $email } is now your default identity.
settings-ident-create-variant = Create variant
settings-ident-variant-count = { $count } { $count ->
        [one] variant
       *[other] variants
    }
settings-ident-inherits = Uses { $base } for: { $fields }
settings-ident-field-replyTo = reply-to
settings-ident-field-autoBcc = automatic Bcc
settings-ident-field-organization = organization
settings-ident-field-pgpKeyId = OpenPGP key
settings-ident-field-signatureName = signature
settings-ident-delete-default-body = This is your default identity. Your oldest remaining identity becomes the default. You will no longer be able to send from this identity. Drafts and sent messages are not affected.
settings-ident-variants-choice-title = Delete { $email }?
settings-ident-variants-choice-body = This identity has { $count } { $count ->
        [one] variant
       *[other] variants
    }. Delete { $count ->
        [one] it
       *[other] them
    } too, or keep { $count ->
        [one] it
       *[other] them
    } as separate identities. A kept variant copies the settings it inherited from this identity.
settings-ident-delete-with-variants = Delete identity and variants
settings-ident-delete-keep-variants = Delete identity, keep variants
settings-ident-new-variant = New variant
settings-ident-edit-variant-title = Edit variant
settings-ident-variant-intro = A variant of { $base }. Leave a field empty to use the value from that identity.
settings-ident-label-label = Variant label
settings-ident-label-required = Enter a label for this variant, such as Newsletters.
settings-ident-inherit-hint = Empty: uses { $value } from the base identity.
settings-ident-inherit-none = nothing

settings-check-policy-allow = Send without asking
settings-check-policy-warn = Ask each time
settings-check-policy-warn-remember = Ask, and let me stop asking
settings-check-policy-deny = Block sending
settings-check-invalid = Invalid recipient addresses
settings-check-attachment = Attachment mentioned but missing
settings-check-subject = Empty subject
settings-check-help = What to do when the check finds a problem. Asking always offers Send anyway; only Block sending stops a message.
settings-external-warn-remember = Ask, and let me stop asking
settings-external-deny = Block sending
settings-auto-chip = Finish a recipient when I type a space, comma or semicolon
settings-auto-chip-help = A valid address becomes a finished recipient and the separator is added for you.
settings-recipient-separator = Recipient separator
settings-recipient-separator-comma = Comma
settings-recipient-separator-semicolon = Semicolon
settings-header-collapse = Message header (To, Cc, Subject)
settings-header-collapse-expanded = Always show
settings-header-collapse-collapsed = Fold to a summary line
settings-header-collapse-auto = Fold while I write the body
settings-header-collapse-help = Folded, the header shows one line such as To: Ana +2 and opens when you click it or a field needs attention.
settings-header-auto-collapse = Fold the header after writing (seconds)
settings-header-auto-collapse-help = When the body has had focus for this many seconds and the header has a recipient and a subject, it folds to the summary line. 0 turns this off.
settings-retention-title = Retention

settings-folder-icon-camera = Camera
settings-folder-icon-music = Music
settings-folder-icon-film = Film
settings-folder-icon-lightbulb = Idea
settings-folder-icon-rocket = Rocket
settings-folder-icon-trophy = Trophy
settings-folder-icon-leaf = Leaf
settings-folder-icon-globe = Globe
settings-folder-icon-cloud = Cloud
settings-folder-icon-bookmark = Bookmark
settings-folder-icon-wallet = Wallet
settings-folder-icon-medical = Medical
settings-folder-icon-bell = Bell
settings-folder-icon-key = Key
settings-folder-icon-receipt = Receipt
settings-folder-icon-cart = Shopping cart
settings-folder-icon-package = Package
settings-folder-icon-wrench = Tools
settings-folder-icon-chart = Chart
settings-folder-icon-team = Team
settings-folder-icon-store = Store
settings-folder-icon-office = Office
settings-folder-icon-laptop = Laptop
settings-folder-icon-crown = Crown
settings-folder-icon-family = Family
settings-folder-icon-group-general = General
settings-folder-icon-group-mail = Mail
settings-folder-icon-group-work = Work and companies
settings-folder-icon-group-finance = Finance and banking
settings-folder-icon-group-travel = Travel and home
settings-folder-icon-group-personal = Personal and fun
settings-folder-icon-group-tech = Tech and tools
settings-folder-icon-search-label = Search icons
settings-folder-icon-no-match = No icons match
settings-folders-list-card = Folder list and order
settings-shortcuts-search = Search shortcuts

# Message badges (Message display)
settings-message-badges = Message badges
settings-message-badges-help = Choose which badges appear in the header of an open message. Priority marks are set under Folders and sidebar. You can also right-click a badge to hide it.
settings-badge-auth = Authentication (DMARC)
settings-badge-auth-help = The DMARC result; it opens the full security details.
settings-badge-spam = Spam score
settings-badge-spam-help = The score the receiving server wrote into the message headers.
settings-badge-sanitized = Sanitized HTML
settings-badge-sanitized-help = What the HTML sanitizer did to the message. Only when notable shows it when something was blocked.
settings-badge-folder = Folder
settings-badge-folder-help = Where the message is stored. Only when notable shows it for Junk and Trash.
settings-badge-list = Mailing list
settings-badge-list-help = The mailing list the message came from; it opens the subscription details and actions. Only when notable shows it when mail keeps arriving after you unsubscribed.
settings-badge-mode-always = Always
settings-badge-mode-notable = Only when notable
settings-badge-mode-never = Never
settings-badge-density = Badge size
settings-badge-density-help = Compact or comfortable height and spacing for every badge.
settings-badge-density-compact = Compact
settings-badge-density-comfortable = Comfortable
settings-badge-labels = Badge labels
settings-badge-labels-help = Icon with text, or the icon alone (the full text stays in the tooltip and for screen readers).
settings-badge-labels-text = Icon and text
settings-badge-labels-icon = Icon only

settings-folders-hide-empty = Hide empty folders in the sidebar
settings-folders-hide-empty-help = Folders reappear when they contain messages. Inbox, search folders, folders with unknown counts, and parents of visible folders stay shown. Override individual folders under Properties, Display; every folder remains in this list.

cache-keepIndefinitely = Keep cached mail indefinitely
cache-keepIndefinitely-help = Off by default. Keep encrypted copies in this browser across reloads without age expiry. Online messages still refresh. The entry and byte limits still apply. Turning this off or clearing cached mail removes saved copies. Browser data clearing can also remove them. Attachments are not downloaded for offline use.
cache-help-durable = Keep recently visited folders and messages ready to open. By default, copies stay in this tab's memory. Enable indefinite storage to keep encrypted copies across reloads. Preloading never marks mail read or loads remote images.

settings-folder-colour = Folder colour
settings-folders-colour = Default folder colour
settings-folders-colour-help = Colours folder icons and names. Edit a folder to give it its own colour.

settings-notif-view-enabled = Enable the Notifications view
settings-notif-view-sidebar = Show Notifications in the sidebar
settings-notif-view-help = Controls the notification centre view. Security notices, mail toasts and browser alerts keep their own settings.

settings-badge-importance = Importance
settings-badge-importance-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-follow-up = Follow-up
settings-badge-follow-up-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-snooze = Snooze
settings-badge-snooze-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-receipts = Read receipts
settings-badge-receipts-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-delivery = Delivery status
settings-badge-delivery-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-dates = Message dates
settings-badge-dates-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-sensitivity = Sensitivity
settings-badge-sensitivity-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-reply-by = Reply deadline
settings-badge-reply-by-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-expires = Expiry
settings-badge-expires-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.
settings-badge-supersedes = Replaced messages
settings-badge-supersedes-help = Choose always, only when notable, or never. Notable highlights unusual values, active reminders, receipts, delivery events or approaching deadlines. Existing message data is kept.

settings-shortcuts-activation-toast = Show keyboard shortcut toasts
settings-shortcuts-activation-toast-help = Briefly show the action and keys when a shortcut is used. This confirms activation, not completion. Typing, menu clicks and held-key repeats do not trigger it. Off by default.
settings-shortcut-activated = Shortcut: { $action } ({ $keys })

settings-permissions-push-worker-error = The background worker could not start. Reload the app and try again.
settings-permissions-push-server-error = The server could not register background notifications. Check the account settings and try again.
settings-permissions-push-browser-error = The browser could not create a push subscription. Check site permissions, browser support and network access.
settings-permissions-push-unlinked = This browser has a push subscription that is not yet linked to this account.

cache-prefetchEnabled-help = Prepare likely next folders before opening them. Enabled by default; requires the session cache.
cache-hoverEnabled-help = Prepare a folder when the pointer rests on it, after the delay below. Requires speculative preloading.
cache-focusEnabled-help = Prepare a folder when you focus it with the keyboard, after the delay below. Requires speculative preloading.
cache-dwellMs-help = How long the pointer or keyboard focus must stay on a folder before preloading starts.
cache-idleEnabled-help = Prepare nearby folders when you are not interacting with the app. Requires speculative preloading.
cache-idleDelayMs-help = How long to wait after your last interaction before idle preloading starts.
cache-maxConcurrency-help = Maximum background requests running together. Lower values use less bandwidth and server capacity.
cache-maxQueued-help = Maximum waiting preload jobs. Requests beyond this limit are dropped; already running jobs continue.
cache-preloadMessages-help = Fetch visible and nearby message bodies in the background so they open faster. On by default. Uses more data and cache space; folder exclusions, delays and size limits still apply. Does not mark messages read or load remote images.

settings-badge-auth-sent = Authentication on sent messages
settings-badge-spam-sent = Spam scores on sent messages
settings-badge-sent-help = Sent messages usually have no recipient authentication or spam results. Choose whether to show these classifications in Sent.

settings-offline-enabled = Offline access
settings-offline-enabled-help = Keep encrypted copies of cached mail, calendars, tasks, notes and contacts on this device. Only cached content is available offline; queued changes wait for a verified connection.

settings-offline-usage = Cached: { $size } in { $count } items · Protected: { $protected }
settings-offline-storage-error = Encrypted storage could not be accessed. Try again after checking browser storage permissions.

settings-sync-headers-window = Offline header window
settings-sync-headers-window-help = Synchronize recent message headers, within the encrypted storage budget. Older mail remains available online.
settings-sync-bodies = Message bodies
settings-sync-bodies-help = Fetch bodies when opened, or download them in advance for offline reading.
settings-sync-attachments = Attachments
settings-sync-attachments-help = Cache opened files, prefetch inline images, or prefetch permitted attachments up to 10 MiB each. Risk warnings are never accepted automatically.
settings-sync-option-30 = 30 days
settings-sync-option-90 = 90 days
settings-sync-option-365 = 365 days
settings-sync-option-all = All available mail
settings-sync-option-on-demand = When opened
settings-sync-option-prefetch = Prefetch for offline use
settings-sync-option-inline = Inline images
settings-sync-option-all-attachments = All permitted attachments

settings-row-actions-custom-title = Quick action layout
settings-row-actions-custom-help = Choose the quick actions, arrange their order, or place them in More. Hidden actions remain available in the message context menu.
settings-row-action-up = Move { $name } up
settings-row-action-down = Move { $name } down

settings-permissions-push-account-help = Choose the mailbox to configure. Browser permission is shared, but registration and removal apply only to the selected account.

# Notification channels and browser cache controls
settings-alert-notifications-incoming-toast = New-mail toast
settings-alert-help-notifications-incoming-toast = Show an in-app alert when matching mail arrives.
settings-alert-notifications-incoming-native = Native new-mail notification
settings-alert-help-notifications-incoming-native = Use browser or operating-system notifications. Browser permission is required.
settings-alert-notifications-incoming-tab = Flash the browser tab
settings-alert-help-notifications-incoming-tab = Alternate the tab title until focused or the alert timeout expires. Reduced motion uses a steady indicator.
settings-alert-notifications-incoming-highlight = Highlight arriving messages
settings-alert-help-notifications-incoming-highlight = Briefly highlight newly received rows without changing selection.
settings-alert-notifications-incoming-foreground = Native notifications while focused
settings-alert-help-notifications-incoming-foreground = Also show native alerts while this window is being used.
settings-alert-notifications-incoming-include-junk = Allow spam-folder alerts
settings-alert-help-notifications-incoming-include-junk = Spam is muted unless this is enabled. Folder scope and mute rules still apply.
settings-alert-notifications-incoming-duration-seconds = New-mail attention duration
settings-alert-help-notifications-incoming-duration-seconds = Seconds before tab attention and row highlights stop (2–120).
settings-alert-notifications-incoming-scope = New-mail folder scope
settings-alert-help-notifications-incoming-scope = Choose Inbox only, all received folders, or selected folders. Drafts, Sent and Trash never trigger new-mail alerts.
settings-alert-notifications-events-queued = Message queued or scheduled
settings-alert-help-notifications-events-queued = Choose alerts after a message is successfully queued or scheduled. You can still cancel queued mail from the Outbox when alerts are hidden.
settings-alert-notifications-events-sent = Message accepted by the mail server
settings-alert-help-notifications-events-sent = Choose alerts after successful submission. This does not prove recipient delivery.
settings-alert-notifications-events-failed = Sending failed or uncertain
settings-alert-help-notifications-events-failed = Choose alerts for send failures and uncertain outcomes; the Outbox retains the status.
settings-alert-notifications-events-security = New security notices
settings-alert-help-notifications-events-security = Choose alerts for new security-centre records. Records remain available when alerts are muted.
settings-alert-notifications-events-update = New application version
settings-alert-help-notifications-events-update = Choose alerts when a new application version becomes available.
settings-alert-notifications-toasts-enabled = Show toasts
settings-alert-help-notifications-toasts-enabled = Enable transient in-app alerts. Persistent progress and undo controls stay available.
settings-alert-notifications-toasts-success = Success toasts
settings-alert-help-notifications-toasts-success = Show success confirmations.
settings-alert-notifications-toasts-info = Information toasts
settings-alert-help-notifications-toasts-info = Show informational alerts.
settings-alert-notifications-toasts-warning = Warning toasts
settings-alert-help-notifications-toasts-warning = Show transient warnings.
settings-alert-notifications-toasts-error = Error toasts
settings-alert-help-notifications-toasts-error = Show transient error alerts. Errors still remain in their owning views.
settings-alert-notifications-toasts-duration-seconds = Toast duration
settings-alert-help-notifications-toasts-duration-seconds = Default duration in seconds for ordinary alerts. Timed actions keep their own deadlines.
settings-alert-notifications-toasts-limit = Visible toast limit
settings-alert-help-notifications-toasts-limit = Maximum number of ordinary toasts visible together (1–8).
settings-alert-notifications-toasts-swipe = Swipe to dismiss
settings-alert-help-notifications-toasts-swipe = Allow dismissing toasts with a horizontal touch or pen gesture.
settings-alert-offline-request-persistence = Offer persistent browser storage
settings-alert-help-offline-request-persistence = When encrypted offline mail is enabled, offer a browser persistence request to protect the cache from automatic eviction.
settings-alert-notifications-incoming-folders = Selected alert folders
settings-alert-help-notifications-incoming-folders = Folder IDs included when selected-folder scope is used.
settings-alert-notifications-incoming-muted-folders = Muted folders
settings-alert-help-notifications-incoming-muted-folders = Never alert for messages in these folders, including when a notify rule matches.
settings-alert-channels-title = New-mail channels
settings-alert-events-title = Other notification events
settings-alert-toasts-title = Toast appearance and behaviour
settings-alert-folder-help = Muted folders take priority. Matching mute rules suppress all new-mail channels. Sent, Drafts and Trash are always excluded.
settings-alert-scope-received = All received folders
settings-alert-scope-inbox = Inbox only
settings-alert-scope-selected = Selected folders
settings-alert-mode-none = No alert
settings-alert-mode-toast = In-app toast
settings-alert-mode-native = Native notification
settings-alert-mode-both = Toast and native notification
settings-alert-folders-title = Folder notifications
settings-storage-offer = Protect this device's offline mail cache from automatic browser eviction?
settings-storage-request = Request persistent storage
settings-storage-granted = Persistent storage granted for this site.
settings-storage-refused = The browser did not grant persistence. Cached mail may be evicted; you can retry in settings.
settings-storage-quota = Browser storage: { $used } used of { $quota } available to this site.
settings-storage-quota-help = The browser controls the quota and may grant persistence without showing a dialog. Persistence does not reserve extra disk space. Cache budgets apply to this device; linked mailboxes share the site's storage.
settings-storage-budget-warning = The configured cache budget exceeds the browser's estimated quota. The browser may refuse additional cached data.

settings-alert-new-update = A new application version is available.
settings-alert-new-security = A new security notice needs your attention.

settings-alert-tab-mail = New mail
settings-alert-tab-events = Events & toasts
settings-alert-tab-browser = Browser & storage
settings-alert-tab-quiet = Quiet hours & rules
settings-alert-manage-rules = Manage notification rules
settings-alert-back = Back to notifications
settings-alert-rule-intro = Match text in a sender, subject or folder name. Matching mute rules take priority. Rules are saved only after validation.
settings-alert-rule-empty = No notification rules yet. Add a rule to mute matching mail or explicitly allow it within your selected folders.
settings-alert-rule-editor = Notification rule
settings-alert-rule-name = Rule name (optional)
settings-alert-rule-invalid = Enter matching text (up to 256 characters) and a name of up to 128 characters.
settings-alert-rule-deleted = Notification rule deleted.

settings-alert-background-scope = Folder-scoped or muted-folder alerts are evaluated while Mailwoman is open. Content-free background system alerts are suppressed for these scopes so they cannot bypass your preferences.

settings-alert-notifications-incoming-only-matching-rules = Only notify matching rules
settings-alert-help-notifications-incoming-only-matching-rules = Notify only mail matching a Notify rule. Matching mute rules, quiet hours and muted folders still take priority.

cache-preloadHeaders = Preload message headers
cache-preloadHeaders-help = Fetch additional recipient, delivery and reply headers with message lists.

settings-folder-icon-stethoscope = Stethoscope
settings-folder-icon-pill = Medicine
settings-folder-icon-hospital = Hospital
settings-folder-icon-heartbeat = Heartbeat
settings-folder-icon-firstAid = First aid
settings-folder-icon-tooth = Dental care
settings-folder-icon-clipboard = Clipboard
settings-folder-icon-presentation = Presentation
settings-folder-icon-hardHat = Construction
settings-folder-icon-handshake = Partnership
settings-folder-icon-gamepad = Gaming
settings-folder-icon-bicycle = Cycling
settings-folder-icon-dumbbell = Fitness
settings-folder-icon-guitar = Guitar
settings-folder-icon-scissors = Crafts and sewing
settings-folder-icon-ball = Sports
settings-folder-icon-microscope = Research
settings-folder-icon-flask = Science lab
settings-folder-icon-atom = Physics
settings-folder-icon-ruler = Design and measurements
settings-folder-icon-creditCard = Bank cards
settings-folder-icon-coins = Savings and payments
settings-folder-icon-piggyBank = Savings
settings-folder-icon-calculator = Accounting
settings-folder-icon-basket = Groceries
settings-folder-icon-barcode = Orders and stock
settings-folder-icon-truck = Deliveries
settings-folder-icon-coupon = Offers and coupons
settings-folder-icon-scales = Legal matters
settings-folder-icon-stamp = Official documents
settings-folder-icon-certificate = Certificates
settings-folder-icon-ballot = Public services and voting
settings-folder-icon-passport = Passports and visas
settings-folder-icon-paw = Pets
settings-folder-icon-cat = Cats
settings-folder-icon-dog = Dogs
settings-folder-icon-flower = Gardening
settings-folder-icon-tree = Nature
settings-folder-icon-tent = Camping
settings-folder-icon-planet = Space
settings-folder-icon-dice = Board games
settings-folder-icon-puzzle = Puzzles
settings-folder-icon-car = Driving
settings-folder-icon-boat = Sailing
settings-folder-icon-terminal = Terminal
settings-folder-icon-database = Database
settings-folder-icon-code = Programming
settings-folder-icon-chip = Electronics
settings-folder-icon-network = Networks
settings-folder-icon-usb = Storage and USB
settings-folder-icon-bug = Bugs and testing
settings-folder-icon-phone = Telephone
settings-folder-icon-smartphone = Mobile services
settings-folder-icon-antenna = Telecommunications
settings-folder-icon-satellite = Satellite services
settings-folder-icon-router = Internet and broadband
settings-folder-icon-headset = Customer support
settings-folder-icon-kanban = Projects and planning
settings-folder-icon-target = Goals
settings-folder-icon-milestone = Milestones
settings-folder-icon-shapes = Shapes
settings-folder-icon-personAdd = New contact
settings-folder-icon-teamAdd = New team
settings-folder-icon-idCard = Identification
settings-folder-icon-policy = Policies
settings-folder-icon-audit = Audit
settings-folder-icon-compliance = Compliance
settings-folder-icon-privacy = Privacy
settings-folder-icon-roles = Roles
settings-folder-icon-admins = Administrators
settings-folder-icon-palette = Art and painting
settings-folder-icon-person = People
settings-folder-icon-heartHome = Home and family
settings-folder-icon-keyboard = Keyboard
settings-folder-icon-serverMetadata = Servers
settings-folder-icon-diagnostics = Diagnostics
settings-folder-icon-bolt = Energy
settings-folder-icon-smile = Fun
settings-folder-icon-apple = Apple
settings-folder-icon-linux = Linux
settings-folder-icon-windows = Windows
settings-folder-icon-android = Android
settings-folder-icon-docker = Docker
settings-folder-icon-github = GitHub
settings-folder-icon-group-projects = Projects and goals
settings-folder-icon-group-partners = Partners and contacts
settings-folder-icon-group-administration = Government and administration
settings-folder-icon-group-shopping = Shopping and deliveries
settings-folder-icon-group-health = Health and medical
settings-folder-icon-group-education = Education and research
settings-folder-icon-group-hobbies = Hobbies and sport
settings-folder-icon-group-family = Family and pets
settings-folder-icon-group-platforms = Platforms
settings-folder-icon-group-telecom = Telecom and support

settings-signature-position = Signature position
settings-signature-position-help = Place the signature after your text and before quoted messages by default. New messages always place it at the end.
settings-signature-position-own = After my text, before quoted messages
settings-signature-position-end = End of the entire message

# Sign-in mail summary
settings-alert-loginSummary-title = Mail since your last check
settings-alert-notifications-login-summary-enabled = Sign-in mail summary
settings-alert-help-notifications-login-summary-enabled = Show new Inbox and Spam counts since the last successful mail check. The first check establishes a baseline silently.
settings-alert-notifications-login-summary-inbox = Include Inbox
settings-alert-help-notifications-login-summary-inbox = Count messages received in the Inbox since the previous check.
settings-alert-notifications-login-summary-spam = Include Spam
settings-alert-help-notifications-login-summary-spam = Include a separate Spam count, independently of live spam alerts.
settings-alert-notifications-login-summary-unread-only = Count unread messages only
settings-alert-help-notifications-login-summary-unread-only = Exclude messages already marked as read from the summary.
settings-alert-notifications-login-summary-linked-accounts = Include linked mailboxes
settings-alert-help-notifications-login-summary-linked-accounts = Also check linked mailboxes. Each mailbox uses its own summary preferences and policy.
settings-alert-notifications-login-summary-quiet-hours = Respect quiet hours
settings-alert-help-notifications-login-summary-quiet-hours = Suppress this summary during configured quiet hours. The check is still recorded.
settings-alert-notifications-login-summary-show-empty = Show an empty summary
settings-alert-help-notifications-login-summary-show-empty = Show the summary even when no new messages were found.
settings-alert-notifications-login-summary-duration-seconds = Summary duration (seconds)
settings-alert-help-notifications-login-summary-duration-seconds = Seconds the summary stays visible; hover or focus pauses dismissal.
settings-alert-notifications-login-summary-minimum-away-minutes = Minimum time away (minutes)
settings-alert-help-notifications-login-summary-minimum-away-minutes = Skip the summary after brief reloads or account switches. Zero allows every successful return.
settings-alert-notifications-login-summary-lookback-days = Maximum lookback (days)
settings-alert-help-notifications-login-summary-lookback-days = Count at most this many days of received mail after a long absence.

settings-folders-user-section-collapsible = Allow collapsing User folders
settings-folders-user-section-collapsible-help = When disabled, the section stays expanded and its toggle is hidden.
settings-storage-pressure-request = Storage is nearly full. Request protection from eviction, and review your cache size. This does not guarantee additional space.
settings-storage-pressure-cleanup = Storage is nearly full. Review and clear cached mail to free space; unsent changes are preserved by the cache controls.
settings-storage-review = Review storage

smart-archive-option-strategy-ai-context = AI with message context (requires assistant permission; always reviewed)

smart-archive-historyDays = History age in days
smart-archive-historyDays-help = Search only this many days of history in every eligible folder. Zero searches all dates. Maximum: 36,500 days.

smart-archive-history-per-folder = Maximum history messages per folder
smart-archive-history-per-folder-help = Inspect up to 10–100,000 recent history records independently in each eligible folder. Default: 1,000 per folder. Only metadata is fetched; capped or unavailable folder scans require review.

cache-persistLists = Keep message lists in this browser
cache-persistLists-help = Enabled by default. Keep encrypted folder and search list metadata between visits, within the cache size limits. Message bodies use their separate storage setting. Disabling this clears saved lists for the current account.
cache-listRetentionSeconds = Message list retention (seconds)
cache-listRetentionSeconds-help = Keep saved lists for 30 days by default. Choose from one hour up to three years. Lists refresh when opened; expired snapshots are discarded.
cache-deltaUpdates = Refresh lists using changes
cache-deltaUpdates-help = Enabled by default. Reuse saved query and message change states and fetch changed headers. Unsupported or expired change states trigger a full refresh.

smart-archive-rules = Saved archive rules
smart-archive-rules-help = Rules are checked in order. All criteria must match, ignoring letter case. Rules apply only to the specified mailbox and storage source. Body criteria use the complete body, never its preview, and may require review.
smart-archive-rules-invalid = Enter a mailbox, storage source and at least one valid matching criterion. Skip rules cannot have a destination. At most 100 unique rules are allowed.
smart-archive-rule-enabled = Enabled
smart-archive-rule-edit = Edit rule
smart-archive-rule-up = Move rule up
smart-archive-rule-down = Move rule down
smart-archive-rule-remove = Remove rule
smart-archive-rule-add = Add rule
smart-archive-rule-accountId = Mailbox account ID
smart-archive-rule-storageAuthority = Storage source authority
smart-archive-rule-sender = Exact sender address
smart-archive-rule-senderDomain = Exact sender domain
smart-archive-rule-subjectContains = Subject contains
smart-archive-rule-bodyContains = Complete message body contains
smart-archive-rule-folderId = Destination folder ID (archive only)
smart-archive-rule-action = Action
smart-archive-rule-archive = Archive to folder
smart-archive-rule-skip = Skip archiving
smart-archive-rule-save-help = New rules are placed first. Editing keeps the current priority. Empty criteria are ignored. Matching uses literal text, without regular expressions. Mailbox and storage source remain explicit when editing.
smart-archive-rule-save = Save rule first
smart-archive-rule-cancel = Cancel editing

settings-mailing-lists-title = Remembered mailing lists

settings-mailing-lists-help = Lists encountered in messages you opened. Review the saved sender-provided commands before taking action; this is not a live subscription directory.

settings-mailing-lists-private = Saved privately in this browser's encrypted storage when available; not synced to other devices.

settings-mailing-lists-session = Remembered for this session. Private browser storage is currently unavailable.

settings-mailing-lists-search = Search remembered lists

settings-mailing-lists-empty = No remembered lists match.

settings-mailing-lists-manage = Manage

settings-mailing-lists-forget = Forget

settings-mailing-lists-requested = Unsubscribe requested; delivery status is unverified

settings-mailing-lists-still-receiving = Mail received after the unsubscribe request

settings-mailing-lists-observed = Seen in your mail; subscription status is unverified

settings-mailing-lists-kept = Kept sender

settings-mailing-lists-subscribe = Subscribe (sender-provided link)

cache-help-browser-storage = Keep visited folders and searches ready to open. Message lists are encrypted and retained in this browser for 30 days by default, within the entry and byte limits. Opened bodies stay in session memory unless indefinite storage is enabled. Preloading never marks messages read or loads remote images.
cache-retention-indefinite-help = Off by default. Keep opened message bodies in encrypted browser storage without an age limit. Saved lists also ignore their retention timer while their separate storage switch is enabled. Turning this off removes saved bodies and restores the list retention limit. Clear cached mail removes both. Attachments are not downloaded for offline use.

smart-archive-rule-save-existing = Save rule
settings-mail-feature-showRibbonSidebarCompose = Show Compose in the ribbon sidebar
settings-mail-feature-showRibbonSidebarCompose-help = Adds a sidebar button in ribbon layout. The ribbon itself stays unchanged.
settings-mail-feature-showRibbonSidebarCreateFolder = Show Create folder in the ribbon sidebar
settings-mail-feature-showRibbonSidebarCreateFolder-help = Adds a sidebar button in ribbon layout. The ribbon itself stays unchanged.
settings-mail-feature-showRibbonSidebarSettings = Show Settings in the ribbon sidebar
settings-mail-feature-showRibbonSidebarSettings-help = Adds a sidebar button in ribbon layout. The ribbon itself stays unchanged.
settings-mail-feature-showRibbonSidebarLogout = Show Log out in the ribbon sidebar
settings-mail-feature-showRibbonSidebarLogout-help = Adds a sidebar button in ribbon layout. The ribbon itself stays unchanged.

settings-shortcuts-record = Record shortcut
settings-shortcuts-listening = Press a shortcut. Escape cancels.
settings-shortcuts-preset = Use preset
settings-shortcuts-disabled = Disable shortcut
settings-shortcuts-unassigned = Unassigned
settings-shortcuts-conflict-with = Also used by { $actions }.
settings-recipient-autocomplete = Recipient autocomplete
settings-recipient-autocomplete-help = Show suggestions as you type in To, Cc and Bcc.
settings-suggest-sent-recipients = Include recent recipients
settings-suggest-sent-recipients-help = Use addresses from Sent. Turning this off clears recent suggestions and keeps saved contacts available.
