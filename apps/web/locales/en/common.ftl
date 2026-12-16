# Mailwoman — common UI strings (source locale: en).
#
# This is the ONE catalog that rides the critical entry bundle (see
# src/i18n/catalog.ts), so keep it to genuinely cross-cutting strings: generic
# buttons, states, and errors reused everywhere. Feature strings belong in their
# own module catalog (mail.ftl, calendar.ftl, …), lazily loaded.
#
# Fluent syntax primer for e1–e4:
#   message-id = Simple text
#   with-arg   = Hello, { $name }!
#   selects    = { $count ->
#       [one] { $count } message
#      *[other] { $count } messages
#   }
# Message ids are kebab-case and MODULE-PREFIXED (common-*, mail-*, calendar-*).

# -- Generic actions ---------------------------------------------------------
common-ok = OK
common-cancel = Cancel
common-close = Close
common-save = Save
common-delete = Delete
common-remove = Remove
common-edit = Edit
common-add = Add
common-back = Back
common-next = Next
common-done = Done
common-apply = Apply
common-confirm = Confirm
common-retry = Retry

# t82: automatic recovery for writes. "Retrying…" shows only after about a second.
common-retrying = Retrying…
common-waiting-online = Waiting for a connection…
common-failure-offline = You are offline. Reconnect, then retry.
common-failure-network = The server could not be reached.
common-failure-server = The server did not answer in time.
common-failure-rate = Too many requests in a short time. Wait a moment, then retry.
common-failure-conflict = This was changed somewhere else at the same time. Reload, then retry.
common-failure-account = The signed-in account changed. Reload the page.
common-failure-linked = This is not available while a linked mailbox is open.
common-failure-refused = The server refused the change.
# Desktop and mobile apps only: under the error shown when the server the app
# was built or provisioned for does not answer at start. The user cannot change
# the server; an administrator can.
common-contact-administrator = If this keeps happening, contact your administrator.
# Desktop and mobile apps only: shown instead of the sign-in screen when the app
# was built without a server address and no provisioning file names one.
common-shell-not-configured = This app has not been set up for a server. Contact your administrator.
common-copy = Copy
common-search = Search
common-more = More
common-yes = Yes
common-no = No

# -- Generic states ----------------------------------------------------------
common-loading = Loading…
common-saving = Saving…
common-empty = Nothing here yet
common-error = Something went wrong
common-error-network = Can’t reach the server. Check your connection and try again.
common-offline = You’re offline

# -- Connection banner (realtime/ConnectionToast.tsx). Shown for a signed-in
#    session only; mounted in the app shell, so it rides the entry bundle. ------
common-conn-connecting = Connecting…
common-conn-degraded = Realtime updates paused — reconnecting
common-conn-offline = You are offline — changes sync when you reconnect
common-conn-auth-expired = Your session expired — please sign in again
common-conn-reconnect = Reconnect
common-conn-sign-in-again = Sign in again
common-conn-reconnecting = Reconnecting…
common-conn-reconnected = Reconnected

# -- New-version notice (state/NewVersionToast.tsx). -------------------------
common-new-version = A new version of Mailwoman is available. Closing this reminds you again in an hour.
common-new-version-reload = Reload now
common-rate-limited = The server is busy. Wait a few seconds and try again.

# -- Toasts (components/toast/ToastRegion.tsx), in the webmail and the admin
#    console. The seconds are the time left on an undo window. -----------------
common-toast-close = Close notification
common-toast-expand = Expand notification
common-toast-collapse = Collapse notification
common-toast-count = { $count } notifications
common-toast-dismiss-all = Dismiss all
common-toast-dismiss-all-label = Dismiss all notifications
common-toast-seconds = { $seconds } s

# -- New-mail notification (App.tsx). The native desktop or mobile notification
#    shown while the app is in the background; the body is the message subject. --
common-notify-new-message = New message
common-notify-no-subject = (no subject)

# -- Generic labels ----------------------------------------------------------
common-required = Required
common-optional = Optional

# -- Narrow-viewport shell (the top bar renders with the entry bundle, before
#    any module catalog has loaded) -------------------------------------------
common-nav-open = Open folders and apps
common-nav-close = Close folders and apps

# -- Attachments (global, cross-account view; rides the entry bundle so the
#    account-wide attachments screen needs no extra catalog fetch) ------------
common-attach-title = Attachments
common-attach-refresh = Refresh attachments
common-attach-open-message = Open the message containing this attachment
common-attach-page-filter-note = Filters apply to this page. Use Next to browse older messages with attachments.
common-attach-pages = Attachment pages
common-attach-previous = Previous
common-attach-next = Next
common-attach-page = Page { $page }
common-attach-column-name = File
common-attach-column-type = Type
common-attach-column-size = Size
common-attach-column-sender = Sender
common-attach-column-subject = Subject
common-attach-column-date = Received
common-attach-search = Search attachments
common-attach-search-placeholder = filename:report type:pdf larger:1mb from:alice
common-attach-filter-type = Filter by type
common-attach-loading = Loading attachments…
common-attach-empty = No attachments match.
common-attach-cat-all = All file types
common-attach-cat-image = Images
common-attach-cat-pdf = PDFs
common-attach-cat-text = Text files
common-attach-cat-audio = Audio
common-attach-cat-video = Videos
common-attach-cat-other = Other files
common-attach-cat-document = Documents
common-attach-cat-spreadsheet = Spreadsheets
common-attach-cat-archive = Archives

# -- Password fields (components/PasswordInput.tsx): the button at the end of
# every password field, on both sign-in screens and in settings. It is a toggle;
# its name stays "Show password" and screen readers announce pressed or not
# pressed. The hide text is the pointer tooltip while the password is shown.
common-password-show = Show password
common-password-hide = Hide password

# -- App modules: the nav-rail names of the modules beside mail (shell/modules.ts)
# and the title of the pinned mail tab (screens/Mailbox.tsx).
common-module-mail = Mail
common-module-calendar = Calendar
common-module-tasks = Tasks
common-module-notes = Notes
common-module-contacts = Contacts
common-module-keys = Keys

# -- Attachment viewers (viewers/): the in-app preview of one attachment and the
# thumbnail strip under a message. The MIME type itself is shown untranslated.
common-viewer-loading = Loading viewer…
common-viewer-loading-audio = Loading audio…
common-viewer-loading-image = Loading image…
common-viewer-loading-video = Loading video…
common-viewer-rendering-pdf = Rendering PDF…
common-viewer-pdf-failed = Could not render this PDF.
common-viewer-pdf-details = Technical details
common-viewer-pdf-details-help = Include these lines when you report the problem. They contain no document content.
common-viewer-no-preview = No inline preview for this file type.
common-viewer-unknown-type = unknown type
common-viewer-download = Download
common-pdf-preview = PDF preview
common-pdf-link-title = Open link from this PDF?
common-pdf-link-help = This opens the destination in a new tab outside Mailwoman.
common-pdf-link-open = Open link
common-viewer-attachments = Attachments
common-open-event = Open event

common-message-preview-too-large = Message attachment previews are limited to 4 MiB. You can still download the original attachment.
common-message-preview-failed = This message attachment could not be previewed. The file may be unsupported, damaged, or the preview worker unavailable. You can still download the original.
common-message-preview-attachments = Files inside this message
common-message-preview-download = Download file
common-message-preview-from = From
common-message-preview-to = To
common-message-preview-date = Date
common-message-preview-open-file = Open { $name }
common-message-preview-save-file = Download { $name }
common-message-preview-back = Back to message
common-message-preview-show-text = Plain text
common-message-preview-show-formatted = Formatted message
common-message-preview-file-failed = This file could not be opened in the preview.
common-message-preview-size-bytes = { $count } bytes
common-attach-cat-message = Email messages

common-error-retry-help = This section is temporarily unavailable. Try again to reload it.
common-error-network-help = Check your connection, then try again. The server may be temporarily unavailable.

common-error-page = This page could not load
common-error-page-help = A page resource could not be downloaded. Try again. If the problem continues, reload the application to get the latest version.
common-reload-app = Reload application
common-new-version-reloading = A new version is available, reloading…

common-attach-account-changed = The account changed while loading attachments. Reopen Attachments for the current account.
common-attach-search-account = Search entire account
common-attach-scanning = Searching all attachments… { $count ->
    [one] 1 file found
   *[other] { $count } files found
}
common-attach-scan-cancelled = Search cancelled · { $count ->
    [one] 1 file found. Results are incomplete.
   *[other] { $count } files found. Results are incomplete.
}
common-attach-scan-incomplete = Search interrupted · { $count } files found. Retry to search the entire account.
common-attach-scan-limited = Showing the first 1,000 matching files. Narrow your filters to find more specific files.
common-attach-scan-complete = Search complete · { $count ->
    [one] 1 file found
   *[other] { $count } files found
}
common-attach-browse-pages = Browse pages
common-attach-cancel-search = Cancel search
multiselect-selected = Selected: { $label }
multiselect-remove = Remove { $label }
multiselect-no-match = No matching options
common-notification-permission-title = Allow notifications?
common-notification-permission-help = Get notified about new messages on this device. You can change this in Settings.
common-notification-permission-allow = Allow notifications
common-notification-permission-later = Not now
common-notification-permission-error = Notifications could not be enabled. Check permission and notification settings, then try again.
common-notifications-enabled = Notifications enabled on this device.
multiselect-count = { $count ->
    [one] 1 selected
   *[other] { $count } selected
}

# Searchable combobox and time-zone picker
combobox-toggle = Show options for { $label }
combobox-empty = No matches
timezone-use-browser = Use browser time zone ({ $zone })
timezone-group-other = Other

common-context-actions = Actions for { $name }
common-open = Open
common-new = New item
common-refresh = Refresh
common-duplicate = Duplicate
common-copy-fingerprint = Copy fingerprint
common-export-public-key = Export public key or certificate
common-context-show = Show
common-context-show-only = Show only this calendar
common-context-color = Color
common-context-import = Import
common-context-export = Export
common-context-pinned = Pinned items
common-context-unpin = Unpin
common-context-my-day = Add to My Day
common-context-remove-my-day = Remove from My Day
common-notify-new-count = New messages: { $count }
common-network-internal = Internal network
common-module-notifications = Notifications
common-actions = Actions

attach-action-forward-files = Forward files
attach-action-forward-messages = Forward associated messages
attach-action-delete-messages = Delete associated messages
attach-action-locate = Locate message
attach-action-select = Select attachments

workspace-view-properties = Workspace view properties
workspace-view-help = Choose sidebar visibility, labels and counts. Administrator locks and feature restrictions always apply.
workspace-view-visibility = Visibility
workspace-view-mode-visible = Always show
workspace-view-mode-hidden = Hidden
workspace-view-mode-notable = Only when notable
workspace-view-name = Display name
workspace-view-count = Show item count
workspace-view-notable-notifications = Shown when there are unread notifications.
workspace-view-notable-calendar = Shown when there are events in the next seven days.
workspace-view-notable-tasks = Shown when there are unfinished tasks.
workspace-view-notable-notes = Shown when there are saved notes.
workspace-view-notable-contacts = Shown when there are contacts.
workspace-view-notable-keys = Shown when there are stored keys.
workspace-view-notable-attachments = Shown when there are attachments.
workspace-view-notable-outbox = Shown when there are pending outgoing messages.
workspace-view-notable-templates = Shown when there are saved templates.

common-conn-accounts = Mailbox connections
common-conn-account-online = Up to date
common-conn-account-syncing = Syncing
common-conn-account-offline = Offline
common-conn-account-degraded = Temporarily unavailable
common-conn-account-auth-expired = Sign-in required
common-conn-account-retry = Retry in { $seconds } s
common-conn-account-recovered = { $account }: connection restored
common-conn-offline-queued = Working offline — { $count } changes queued
common-conn-account-problem = { $account }: { $status }

common-conn-background-unavailable = Keep Mailwoman open to sync queued changes on this device.

notification-center-action-success = { $action } · { $count }

common-loading-still = This page is still loading. Please wait…

attach-action-open-split = Open in split view
attach-action-forward-new = Forward in a new email

common-conn-unstable = Connection unstable — frequent disconnections. Waiting for a stable connection.
common-conn-account-unstable = Unstable connection
common-conn-account-instability = The connection to { $account } is unstable and keeps reconnecting.

# Error reporting controls must work even when a lazy page/catalog cannot load.
ce-ref = Error reference
ce-status-pending = Sending report…
ce-status-reported = Reported
ce-status-off = Reporting is off
ce-status-failed = Report not sent
ce-copy = Copy details
ce-copied = Copied
ce-send = Send report
ce-send-retry = Retry sending
ce-report-help = Administrators can find sent reports in Observability → Client errors using this reference.
common-signed-out = Signed out successfully

common-module-assistant = AI assistant
