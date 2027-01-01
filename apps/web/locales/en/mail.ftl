# Mailwoman — mail core UI strings (source locale: en).
#
# Owned by t8-e1 (web mail core: mailbox screen, message list, reader, composer,
# ribbon, outbox, sweep, tabs). Lazily loaded via `loadCatalog('mail')`. Message
# ids are kebab-case, `mail-` prefixed. User-controlled values interpolated into
# these strings (subjects, sender/display names, filenames) are wrapped with
# `isolate()` at the call site — see docs/i18n.md "RTL & bidi".

# -- Mailbox shell -----------------------------------------------------------
mail-brand = Mailwoman
mail-nav-settings = Settings
mail-compose = Compose
mail-nav-mailboxes = Mailboxes
mail-nav-attachments = Attachments
# The sidebar view of every message with calendar content: invitations, replies, cancellations, .ics files (t78).
mail-nav-events = Events
mail-events-upcoming = Upcoming only
mail-events-filter = Event filter
mail-nav-outbox = Outbox
mail-nav-sharing = Share folder
mail-nav-apps = Apps
mail-logout = Log out
mail-offline = Offline
mail-module-loading = Loading { $module }…

# -- Search ------------------------------------------------------------------
mail-search = Search
mail-show-list-chrome = Show search and actions
mail-search-label = Search mail
mail-search-placeholder = Search mail — from:alice subject:invoice larger:1mb
mail-search-clear = Clear

# -- Message list ------------------------------------------------------------
mail-list-label = Messages
mail-loading = Loading messages…
mail-loading-more = Loading older messages…
mail-empty = No messages
mail-unknown-sender = (unknown sender)
mail-no-subject = (no subject)
mail-pinned = Pinned
mail-has-attachment = Has attachment
# Events view row hint (t78): what the calendar message does.
mail-event-state-invitation = Invitation
mail-event-state-updated = Updated
mail-event-state-cancelled = Cancelled
mail-event-state-reply = Reply
mail-event-state-counter = New time proposed
mail-event-state-event = Event
# Tooltip of the hint: { $state } is one of the labels above, { $when } the event's start.
mail-event-hint = { $state }, { $when }
mail-answered = Answered
mail-forwarded = Forwarded
mail-unread = Unread
mail-flagged = Flagged
# Announced on a selected row; the row also shows a check mark.
mail-selected = Selected
# Announced row summary for screen readers (position within the whole list).
mail-row-position = Message { $pos } of { $total }

# -- Conversation threading (W2) ---------------------------------------------
mail-thread-count = { $count ->
    [one] { $count } message
   *[other] { $count } messages
}
mail-thread-expand = Expand conversation, { $count ->
    [one] { $count } message
   *[other] { $count } messages
}
mail-thread-collapse = Collapse conversation, { $count ->
    [one] { $count } message
   *[other] { $count } messages
}

# -- View options / reading pane (W3) ----------------------------------------
mail-view-options = View options
mail-reading-pane = Reading pane
mail-reading-pane-right = Right
mail-reading-pane-bottom = Bottom
mail-reading-pane-off = Off

# -- Selection and bulk actions (the list toolbar while messages are selected) --
mail-bulk-label = Selected messages
mail-bulk-count = { $count } selected
mail-mark-read = Mark read
mail-mark-unread = Mark unread
# Sets the message's IMAP flag (\Flagged). Not the same as a follow-up reminder.
mail-flag-message = Flag
mail-unflag-message = Remove flag
mail-move-to = Move to folder
mail-move-to-placeholder = Move to…
mail-select-all = Select all
mail-clear-selection = Clear selection

# -- Inbox tabs --------------------------------------------------------------
mail-inbox-filter = Inbox filter
mail-inbox-focused = Focused
mail-inbox-other = Other

# -- Sub-tab strip -----------------------------------------------------------
mail-subtabs-label = Open tabs
mail-subtab-pin = Pin { $title }
mail-subtab-unpin = Unpin { $title }
mail-subtab-tearoff = Open { $title } in a new window
mail-subtab-close = Close { $title }

# -- Per-row actions ---------------------------------------------------------
mail-pin = Pin
mail-unpin = Unpin
mail-snooze = Snooze
mail-snooze-menu = Snooze until
mail-snooze-later = Later today
mail-snooze-tomorrow = Tomorrow
mail-snooze-next-week = Next week
mail-unsnooze = Unsnooze
mail-label = Label
mail-labels-menu = Labels
mail-flag = Flag for follow-up
mail-clear-flag = Clear follow-up
mail-archive = Archive
mail-delete = Delete
# Opens the row's actions where they cannot be revealed by hovering (touch, phone).
mail-row-actions-expand = Show more actions
mail-more-actions = More actions

# -- Reader ------------------------------------------------------------------
mail-reader-label = Message
mail-reader-empty = Select a message to read
# The open message changed elsewhere (t39): the reader keeps its copy and says so.
mail-remote-moved = This message was moved to { $folder } from another device or app. You are still reading the copy you opened.
mail-remote-moved-unknown = This message was moved from another device or app. You are still reading the copy you opened.
mail-remote-deleted = This message was deleted from another device or app. You can keep reading this copy until you close it.
mail-remote-dismiss = Dismiss
mail-back = Back
mail-reader-from = From: { $addr }
mail-reader-to = To: { $addr }
mail-reader-cc = Cc: { $addr }
mail-reader-actions = Message actions
mail-reply = Reply
mail-reply-all = Reply all
mail-reply-draft = Reply in progress
mail-related-reply-drafts = Related reply drafts
mail-reply-draft-activity = Activity
mail-reply-draft-open = Open draft
mail-draft-load-failed = The draft could not be opened. Try again.
mail-forward = Forward
mail-reply-failed = The message could not be prepared. Try again.
mail-reply-unthreaded = The ID of the original message could not be read. This reply will not be threaded with it.
mail-reply-images-omitted =
    { $count ->
        [one] One image could not be included in the reply.
       *[other] { $count } images could not be included in the reply.
    }
mail-spam = Spam
mail-export = Export
mail-export-forbidden = Your administrator has disabled message export for this account.
mail-export-open-failed = Export options could not be opened. Close a workspace tab and try again.
mail-headers-title = Raw message headers
mail-headers-action-help = View the original message headers, including delivery and authentication details.
mail-headers-help = Original headers from the message. Folded lines are preserved; only headers are shown here.
mail-headers-loading = Loading message headers…
mail-headers-failed = Message headers could not be loaded. Check your connection and try again.
mail-headers-copy = Copy headers
mail-headers-copied = Headers copied.
mail-headers-copy-failed = Headers could not be copied. Select the text to copy it manually.
mail-sweep-sender = Clean up this sender
mail-message-body = Message body
mail-no-content = No content
mail-sanitizing = Sanitizing…
mail-attachments = Attachments
mail-attachment-unnamed = (unnamed)
mail-attachment-open = Attachment { $name }
mail-attachment-close = Close attachment
mail-attachment-loading = Loading attachment…
mail-attachment-failed = This attachment could not be downloaded. Try again when the connection is available.
mail-native-file-read-failed = One or more files from the other app could not be read.

# -- Reader: decrypt ---------------------------------------------------------
mail-encrypted-region = Encrypted message
mail-encrypted-note = This message is end-to-end encrypted. Unlock it on this device to read it.
mail-key-passphrase = Key passphrase
mail-decrypt = Decrypt
mail-decrypting = Decrypting…
mail-decrypt-no-key = No private key is available to decrypt this message.
mail-decrypt-failed = Decryption failed

# -- Reply and forward: text written into the outgoing message --------------
# The line above the quoted original of a reply.
mail-quote-attribution = On { $date }, { $name } wrote:
mail-quote-attribution-undated = { $name } wrote:
mail-quote-gmail-attribution = On { $date } at { $time }, { $name } wrote:
mail-quote-apple-mail-attribution = On { $date }, at { $time }, { $name } wrote:
mail-quote-thunderbird-attribution = { $name } wrote on { $date } at { $time }:
# The header block above a forwarded original.
mail-forward-heading = ---------- Forwarded message ----------
mail-forward-apple-mail-heading = Begin forwarded message:
mail-forward-from = From: { $addr }
mail-forward-date = Date: { $date }
mail-forward-subject = Subject: { $subject }
mail-forward-to = To: { $addr }
mail-forward-cc = Cc: { $addr }

# -- Composer ----------------------------------------------------------------
mail-compose-label = Compose message
mail-compose-focus-show-controls = Show composer controls
mail-compose-title = New message
mail-compose-title-reply = Reply
mail-compose-title-reply-all = Reply all
mail-compose-title-forward = Forward
mail-compose-close = Close
mail-compose-from = From
mail-compose-from-default = Default
mail-compose-to = To
mail-compose-to-placeholder = someone@example.org
mail-compose-contact-suggestions = Contact suggestions
mail-compose-cc = Cc
mail-compose-bcc = Bcc
mail-compose-show-cc-bcc = Add Cc or Bcc
mail-compose-bcc-encrypted = An encrypted message lists the key of every recipient, so a Bcc recipient would be visible to the others. Remove the Bcc recipients or turn encryption off.
mail-compose-plaintext-confirm-title = Send decrypted text without encryption?
mail-compose-plaintext-confirm-body = This message quotes text from an encrypted message. It is not set to be encrypted, so the quoted text would be sent unprotected.
mail-compose-plaintext-confirm-send = Send unencrypted
mail-compose-plaintext-confirm-cancel = Go back
mail-compose-subject = Subject
mail-compose-body = Body
mail-compose-attachments = Attachments
mail-compose-remove-attachment = Remove { $name }
mail-compose-attach-nextcloud = Attach from Nextcloud
mail-compose-close-nextcloud = Close Nextcloud
# New-file blob upload (attach a local file from this device)
mail-compose-attach-file = Attach a file
mail-compose-uploading = Uploading…
mail-compose-upload-unavailable = File upload is not available right now.
mail-compose-upload-failed = Could not upload { $name }.
mail-compose-upload-too-large = { $name } is { $size } MB. The maximum upload size is { $max } MB.
mail-compose-send-later = Send later
mail-compose-cancel = Cancel
mail-compose-send = Send
mail-compose-schedule = Schedule
mail-compose-sending = Sending…
mail-compose-encrypted-subject = Encrypted message
mail-compose-dlp-blocked = Sending is blocked by a data-loss-prevention rule (see the warning above).
mail-compose-send-failed = Send failed
mail-compose-send-later-past = Choose a send time in the future, or clear the field to send now.
mail-compose-options = Send options
mail-compose-request-receipt = Request a read receipt
mail-compose-request-receipt-hint = The recipient's mail program may ask them, send one without asking, or ignore the request.
mail-compose-track-opens = Record when this message is opened
mail-compose-track-opens-hint = A 1×1 image that loads from this server is added to the message. Many mail programs block images or load them in advance, so a recorded open does not prove the message was read, and no record does not prove it was not. The recipient is not told.
mail-compose-image-type = { $name } cannot be placed in the text. Use a PNG, JPEG, GIF or WebP image.
# Refusals raised by the send itself. The composer stays open and shows them.
mail-send-not-signed-in = You are not signed in.
mail-send-no-draft-folder = This account has no folder to hold the draft.
mail-send-no-recipient = Add at least one recipient.
mail-send-bad-recipient = { $count ->
    [one] This is not an email address: { $addresses }
   *[other] These are not email addresses: { $addresses }
}
mail-send-later-past = The send time is not in the future. Nothing was sent.
mail-send-schedule-unconfirmed = The server did not confirm the schedule. Check the Outbox before trying again.
mail-send-tracking-failed = Opens cannot be recorded right now, so nothing was sent. Clear "Record when this message is opened" to send without it.

# Attachment details
mail-file-type-document = { $format } document
mail-file-type-text = { $format } text
mail-file-type-workbook = { $format } workbook
mail-file-type-spreadsheet = { $format } spreadsheet
mail-file-type-presentation = { $format } presentation
mail-file-type-archive = { $format } archive
mail-file-type-image = { $format } image
mail-file-type-audio = { $format } audio
mail-file-type-video = { $format } video
mail-file-type-plain = Plain text
mail-file-type-csv = CSV table
mail-file-type-tsv = Tab-separated table
mail-file-type-json = JSON data
mail-file-type-log = Log text
mail-file-type-email = Email message
mail-file-type-outlook = Outlook message
mail-file-type-data = Data file
mail-file-type-calendar = Calendar event
mail-file-type-contact = Contact card
mail-file-type-rich = Rich text
mail-file-type-icon = Icon
mail-file-type-bitmap = Bitmap image
mail-file-type-ogg = Ogg media
mail-file-type-executable = Executable or system file
mail-file-type-macro = Macro-enabled document
mail-send-draft-refused = The server refused this message: { $reason }. Nothing was sent.
mail-send-submission-refused = The server refused to send this message: { $reason }. Nothing was sent.
# Signing-key unlock (sign-on-send)
mail-compose-sign-unlock-title = Unlock signing key
mail-compose-sign-unlock-note = Enter your key passphrase to sign this message. It stays unlocked for this composer only.
mail-compose-sign-unlock = Unlock
mail-compose-sign-unlocking = Unlocking…
mail-compose-sign-no-key = No signing key is available on this device.
mail-compose-sign-unlock-failed = Could not unlock the signing key.
mail-compose-sign-unlock-required = Unlock your signing key to send this signed message.

# Rich-text editor (W1)
mail-compose-format-plain = Plain text
mail-compose-format-rich = Rich text
mail-compose-rt-toolbar = Formatting
mail-compose-rt-bold = Bold
mail-compose-rt-italic = Italic
mail-compose-rt-underline = Underline
mail-compose-rt-strike = Strikethrough
mail-compose-rt-bullet = Bulleted list
mail-compose-rt-ordered = Numbered list
mail-compose-rt-quote = Quote
mail-compose-rt-link = Link
mail-compose-rt-link-placeholder = https://example.org
mail-compose-rt-link-apply = Apply
mail-compose-rt-image = Insert an image
mail-compose-rt-rule = Horizontal line

# Signature picker (W12)
mail-compose-signature = Signature
mail-compose-signature-none = Add a signature…
mail-compose-signature-new = New messages
mail-compose-signature-replies = Replies
mail-editor-body-size = { $size } KiB
mail-editor-body-size-label = Body size
mail-editor-body-size-help = Size of the current body as UTF-8, including HTML markup and embedded images. Message headers and separate attachments are not included.

# Recall (W10)
mail-compose-recall = Recall
mail-compose-recall-action = Recall
mail-compose-recall-holding = Held, waiting to send
mail-compose-recall-scheduled = Scheduled for { $when }

# Drafts drawer (W9)
mail-compose-drafts = Drafts
mail-compose-drafts-empty = No saved drafts
mail-compose-drafts-delete = Delete draft
mail-compose-drafts-no-recipient = (no recipient)

# -- Outbox ------------------------------------------------------------------
mail-outbox-label = Outbox
mail-outbox-refresh = Refresh
mail-outbox-empty = Nothing waiting to send
mail-outbox-load-failed = The Outbox could not be checked. Try Refresh after checking your connection.
mail-outbox-unavailable = Outbox unavailable. Use Refresh to try again.
mail-outbox-send-now = Send now
mail-outbox-cancel = Cancel
mail-outbox-cancel-scheduled = Cancel scheduled send
mail-outbox-cancel-unconfirmed = Could not confirm cancellation. Check the message in Outbox before trying again.
mail-outbox-send-now-unconfirmed = Could not confirm Send now. Check Outbox or Sent before trying again.
mail-outbox-scheduled = Scheduled
mail-outbox-holding = Sending soon
mail-outbox-sent = Sent
mail-outbox-canceled = Canceled
# A held submission is one the server will not send until the mailbox owner
# releases it here (EmailSubmission `mailwomanHold: "manual"`). $name is the
# API key's prefix, or the connected app's client id.
mail-outbox-held = Held
mail-outbox-failed = Not sent
mail-outbox-release = Release
mail-outbox-discard = Discard
mail-outbox-held-note = Held. Not sent until released.
mail-outbox-held-note-api-key = Held — created by API key { $name }. Not sent until released.
mail-outbox-held-note-oauth = Held — created by the connected app { $name }. Not sent until released.
mail-outbox-origin-api-key = Created by API key { $name }
mail-outbox-origin-oauth = Created by the connected app { $name }
mail-outbox-to = To { $recipients }
mail-outbox-no-subject = (no subject)
mail-outbox-attempts = Tried { $count } times. Last error: { $error }
mail-outbox-error = Error: { $error }
mail-outbox-toast-canceled = Send canceled
mail-outbox-toast-discarded = Discarded. The message was not sent.
mail-outbox-toast-sent = Sent
mail-outbox-toast-retrying = Not sent yet: { $error }. It will be tried again.
mail-outbox-toast-failed = Not sent: { $error }
mail-outbox-toast-not-released = Could not send: { $error }
mail-outbox-toast-not-canceled = Could not cancel: { $error }

# -- Network status and the offline queue ------------------------------------
# Raised by the store (state/store.ts, state/slices/offline.ts) and listed by
# the notice above the message list (components/OfflineQueueNotice.tsx).
mail-net-lost = Connection lost — retrying…
mail-net-back = Back online
mail-queue-sent = { $count ->
    [one] Sent { $count } queued change
   *[other] Sent { $count } queued changes
}
mail-queue-failed = { $count ->
    [one] { $count } queued change failed
   *[other] { $count } queued changes failed
}
mail-queue-notice-label = Changes that could not be applied
mail-queue-notice-title = { $count ->
    [one] { $count } change made offline could not be applied
   *[other] { $count } changes made offline could not be applied
}
mail-queue-kind-send = Send “{ $subject }”
mail-queue-kind-send-untitled = Send a message with no subject
mail-queue-kind-move = Move a message
mail-queue-kind-flag = Change a label or flag
mail-queue-kind-draft = Save a draft
mail-queue-kind-pim = Calendar, task, note or contact change
mail-queue-reason = Reason: { $reason }
mail-queue-reason-unknown = The server did not say why.
mail-queue-retry = Retry
mail-queue-discard = Discard
mail-queue-retry-item = Retry: { $what }
mail-queue-discard-item = Discard: { $what }
mail-queue-discarded = Discarded. The change was not applied.
mail-queue-scheduled-title = Scheduled on this device
mail-queue-schedule-waiting = Waiting for a connection to schedule this message.
mail-queue-schedule-awaiting-confirmation = Waiting for the server to confirm this schedule.
mail-queue-schedule-expired = The send time passed before this device could schedule the message. Choose a new time.
mail-queue-schedule-unconfirmed = The send time passed and delivery could not be confirmed. Check the Outbox and Sent before scheduling another copy.
mail-queue-schedule-time = Scheduled for { $when }
mail-queue-schedule-edit = Edit send time
mail-queue-schedule-cancel = Cancel local schedule
mail-queue-schedule-dismiss = Dismiss
mail-queue-schedule-dismiss-item = Dismiss notice for { $what }
mail-queue-schedule-dismissed = Local notice dismissed. Check the Outbox or Sent for delivery status.
mail-queue-schedule-changed = This schedule changed while you were editing. Check its current status and try again.

# -- Sweep dialog ------------------------------------------------------------
mail-sweep-label = Clean up messages
mail-sweep-title = Clean up { $sender }
mail-sweep-all = Delete all from this sender
mail-sweep-keep-latest = Keep the latest, delete the rest
mail-sweep-older-than = Delete older than N days
mail-sweep-block = Delete all and block this sender
mail-sweep-days = Days
mail-sweep-count = { $count ->
    [one] { $count } message will move to Trash
   *[other] { $count } messages will move to Trash
}
mail-sweep-cancel = Cancel
mail-sweep-run = Sweep { $count }
mail-sweeping = Sweeping…

# -- Undo toast --------------------------------------------------------------
mail-undo-dismiss = Dismiss
mail-undo-action = Undo
mail-undo-send-cancel = Cancel
mail-undo-failed = Could not undo

# -- Toasts raised by mail actions (state/slices/mail.ts) ----------------------
mail-toast-label-added = Label added
mail-toast-label-removed = Label removed
mail-toast-pinned = Pinned message “{ $target }”
mail-toast-unpinned = Unpinned message “{ $target }”
mail-toast-snoozed = Snoozed
mail-toast-follow-up-set = Follow-up set
mail-toast-follow-up-cleared = Follow-up cleared
mail-toast-archived = Archived
mail-toast-trashed = Moved to Trash
mail-toast-marked-spam = Marked as spam
mail-toast-marked-not-spam = Marked as not spam
mail-toast-marked-not-spam-count = { $count } messages marked as not spam
mail-toast-no-spam-recovery-inbox = An Inbox that accepts messages is required to mark mail as not spam.
mail-toast-moved-to = Moved to { $folder }
mail-toast-moved = Moved to folder
mail-toast-archived-count = { $count } messages archived
mail-toast-trashed-count = { $count } messages moved to Trash
mail-toast-marked-spam-count = { $count } messages marked as spam
mail-toast-moved-count = { $count } messages moved
mail-toast-moved-to-count = { $count } messages moved to { $folder }
mail-toast-already-in-folder = { $count ->
    [one] This message is already in { $folder }.
   *[other] { $count } messages are already in { $folder }.
    }
mail-toast-marked-read = { $count ->
    [one] Marked as read
   *[other] { $count } messages marked as read
}
mail-toast-marked-unread = { $count ->
    [one] Marked as unread
   *[other] { $count } messages marked as unread
}
mail-toast-flagged = { $count ->
    [one] Flagged
   *[other] { $count } messages flagged
}
mail-toast-unflagged = { $count ->
    [one] Flag removed
   *[other] Flag removed from { $count } messages
}
mail-toast-move-failed = Could not move the messages. Nothing was moved.
mail-toast-update-failed = Could not change the messages. Nothing was changed.
mail-toast-update-refused = { $count ->
    [one] The server refused the change for one message
   *[other] The server refused the change for { $count } messages
}
mail-toast-no-archive-folder = No Archive folder
mail-toast-no-trash-folder = No Trash folder is configured. Choose one in Settings > Folders.
mail-toast-no-spam-folder = No Spam folder
mail-toast-sweep-nothing = Nothing to sweep
mail-toast-swept = { $count ->
    [one] Swept { $count } message
   *[other] Swept { $count } messages
}
mail-toast-load-more-failed = Could not load more messages
mail-toast-export-nothing = Nothing to export
mail-toast-exported = Exported .eml
mail-toast-export-failed = Export failed
mail-toast-send-queued = Queued — will send when back online
mail-toast-tracking-not-bound = The message was sent, but its opens will not be recorded.
mail-toast-send-scheduled = Scheduled to send
mail-toast-sent = Message sent
mail-toast-send-canceled = Send canceled

# -- Ribbon (Outlook-style layout preset) ------------------------------------
mail-ribbon-label = Ribbon
mail-ribbon-tab-home = Home
mail-ribbon-tab-view = View
mail-ribbon-tab-folder = Folder
mail-ribbon-expand = Expand
mail-ribbon-collapse = Collapse
mail-ribbon-group-new = New
mail-ribbon-compose = Compose
mail-ribbon-group-session = Session
mail-ribbon-logout = Log out
mail-ribbon-group-theme = Theme
mail-ribbon-group-density = Density
mail-ribbon-group-settings = Settings
mail-ribbon-more = More…
mail-ribbon-group-folders = Folders
mail-density-compact = compact
mail-density-cozy = cozy
mail-density-relaxed = relaxed

# -- Message security level: the three-position switch in the reader toolbar
# (viewers/MaxSecuritySwitch.tsx). The hint is the tooltip of each position.
mail-maxsec-label = Message security level
mail-maxsec-full = Full
mail-maxsec-full-hint = Sanitized HTML with images and styling.
mail-maxsec-no-media = No media
mail-maxsec-no-media-hint = Sanitized HTML with all images and media removed.
mail-maxsec-plain-text = Plain text
mail-maxsec-plain-text-hint = No HTML rendered — message shown as plain text only.
mail-maxsec-view = View: { $mode }
mail-maxsec-menu = View mode

mail-toast-tab-pinned = Pinned tab “{ $target }”
mail-toast-tab-unpinned = Unpinned tab “{ $target }”

mail-workspace-message = Message
# Read out (polite status) when a message opens and focus stays on its list row.
mail-opened-announcement = Opened: { $subject }
mail-workspace-layout = Workspace layout
mail-workspace-tabs = Tabs
mail-workspace-side-by-side = Side by side
mail-workspace-stack = Stacked
mail-workspace-refresh = Check for new mail
mail-workspace-load-error = This message could not be loaded. Close the tab and try again.

mail-resize-folders = Resize folders sidebar
mail-resize-list = Resize message list
mail-resize-tiles = Resize workspace panes
mail-show-folders = Show folders sidebar
mail-hide-folders = Hide folders sidebar
mail-compact-folders = Compact folder icons
mail-toggle-list = Show or hide message list
mail-toggle-reader = Show or hide reading pane

mail-folder-counts = { $unread } unread, { $total } messages

mail-print = Print / Save as PDF
mail-feature-off = Turned off by your settings or by your administrator
mail-go-to-top = Go to top
mail-send-disabled = Sending is turned off by your settings or by your administrator. You can still save a draft.
mail-print-help = Print this message or choose Save as PDF in the print dialog. External images stay blocked.

mail-file-details = File details and fingerprint
mail-file-type = File type
mail-file-extension = Extension
mail-file-detected = Detected signature
mail-file-unknown = No recognized signature
mail-file-size = Size
mail-file-size-bytes = { $count } bytes
mail-file-hash-unavailable = Fingerprint unavailable (requires a secure browser and a file up to 64 MiB).
mail-file-fingerprint-help = A fingerprint identifies these exact bytes. It does not prove that the file is safe or who created it.
mail-file-warning-executable = This file may execute programs or change system settings. Only download it if you trust its source.
mail-file-warning-macro = This document can contain macros. Do not enable macros unless you have verified the sender and purpose.
mail-file-warning-disguisedName = The filename may disguise its real extension. Check the file details before downloading.
mail-file-warning-typeMismatch = The detected file signature does not match its declared type. The automatic preview has been blocked.
mail-file-warning-activeDocument = This format can contain active content. Its preview is isolated; opening a downloaded copy may behave differently.
mail-file-preview-blocked = Automatic preview is disabled for this file type or type mismatch.
mail-file-details-button = File details
mail-file-details-tooltip = Show file details and fingerprint
mail-file-name = File name
mail-file-copy-name = Copy file name
mail-file-fingerprint = Fingerprint
mail-file-copy-fingerprint = Copy fingerprint
mail-file-copied = Copied to the clipboard.
mail-file-copy-failed = Could not copy to the clipboard.
mail-file-verify-title = Verify the fingerprint
mail-file-verify-help = Compare these groups with a fingerprint the sender gave you another way, such as a call or their website. If every group matches, you have exactly the same bytes.
mail-file-pages = Pages
mail-file-pdf-version = PDF version
mail-file-producer = Producer
mail-file-creator = Created with
mail-file-created = Created
mail-file-encryption = Password protection
mail-file-encryption-password = A password was required to open it
mail-file-encryption-none = No password was asked for

mail-quote-header-from = From:
mail-quote-header-sent = Sent:
mail-quote-header-to = To:
mail-quote-header-cc = Cc:
mail-quote-header-subject = Subject:

mail-spam-score = Spam analysis
mail-spam-score-loading = Checking spam headers…
mail-spam-score-unavailable = Spam score unavailable
mail-spam-score-unverified = Reported by message headers, not independently verified. Sender-supplied headers can be forged.
mail-spam-score-positive = The header reports spam.
mail-spam-score-negative = The header reports a non-spam result.
mail-spam-score-unknown = No verdict was supplied with this score.

mail-external-recipients = External recipients
mail-external-count = { $count } recipient(s) outside trusted domains
mail-external-help = Check the To, Cc and Bcc recipients before sending confidential information. Trust is based on the selected sending identity and your effective domain policy.
mail-external-reviewed = I have checked these external recipients.
mail-external-confirm-required = Review and confirm the external recipients before sending.
mail-quick-reply = Quick reply
mail-quick-reply-help = Offer a compact reply in the message reader with recipients already filled in. Off by default. The normal safety checks and send options still apply.
mail-quick-reply-expand = Edit recipients and subject

mail-attachment-policy-loading = Checking attachment policy…
mail-attachment-policy-unavailable = Attachment policy could not be checked. Try again before opening this file.
mail-attachment-policy-blocked = Your administrator has blocked this attachment or its original download.
mail-attachment-policy-warning = Your administrator recommends caution with this attachment. Only continue if you trust its source.
mail-attachment-policy-acknowledge = I understand — continue
mail-attachment-policy-no-preview = Attachment previews are disabled by your administrator. Original downloads may still be available.

mail-time-sent = Sent
mail-time-received = Received
mail-time-unknown = Not provided
mail-time-comparison = Time in { $zone }
mail-time-privacy = The comparison zone is your selection. Message timestamps do not identify anyone's location.
mail-time-event-comparison = Event time comparison
mail-time-ambiguous = This local time occurs twice when clocks change. Both possible instants are shown; check the event's intended offset before saving.
mail-bulk-add-label = Add label
mail-select-messages = Select messages
mail-bulk-remove-label = Remove label
mail-mark-spam = Mark as spam
mail-bulk-forward = Forward selected messages as attachments
mail-bulk-download = Download selected messages as mbox
mail-bulk-forward-subject = Forwarded messages ({ $count })
mail-bulk-transfer-failed = The selected messages could not be prepared. Select up to 100 messages totaling at most 32 MiB, and check your account's export permissions.
mail-toast-labels-added = Added label { $label } to { $count } messages
mail-toast-labels-removed = Removed label { $label } from { $count } messages

mail-action-help-reply = Reply to the sender in a new compose tab.
mail-action-help-reply-all = Reply to the sender and the other recipients in a new compose tab.
mail-action-help-forward = Review and forward this message to recipients you choose.
mail-action-help-pin = Keep this message pinned for easy access, or remove its pin.
mail-action-help-read = Change whether this message is marked as read. You can undo the change.
mail-action-help-flag = Set or remove the message flag for follow-up.
mail-action-help-archive = Move this message to the configured archive folder.
mail-action-help-delete = Move this message to the trash folder. You can undo the move.
mail-action-help-spam = Mark this message as junk and move it to the configured spam folder.
mail-action-help-not-spam = Mark this message as not spam and move it to the Inbox.
mail-action-help-export = Open the export page to download this message in a format you choose.
mail-action-help-sweep = Review the other messages from this sender and choose what to clean up (delete all, keep the latest, delete older ones or block the sender) before anything is applied.

mail-empty-trash = Empty trash
mail-trash-help = Review and permanently delete messages currently in Trash. This cannot be undone.
mail-trash-preparing = Preparing a snapshot of the messages in Trash…
mail-trash-prepare-failed = The Trash preview could not be prepared. Check your connection and reopen it. No messages were deleted.
mail-trash-confirm = Permanently delete { $count } messages from Trash? This cannot be undone. Messages arriving after this preview are excluded; messages moved out of Trash are skipped.
mail-trash-limit = This operation includes up to { $count } messages. More remain in Trash; review another operation afterward to remove them.
mail-trash-permanent = Delete permanently
mail-trash-stop = Stop after the current request
mail-trash-progress = Deleted { $deleted }; skipped { $skipped } messages no longer in Trash; { $remaining } still in this preview.
mail-trash-stopped = Deletion stopped. Confirmed deleted: { $deleted }; skipped: { $skipped }; remaining: { $remaining }; outcome unknown: { $uncertain }. Check Trash before starting another operation.
mail-links-title = Message links
mail-links-review = Review links ({ $count })
mail-links-help = Message links open only after you review their destination here. No destination is fetched automatically.
mail-links-inert = Use Review links above the message to inspect and open this destination.
mail-links-limit = The first 100 distinct supported destinations are listed. Additional links remain inactive in the message.
mail-links-destination = Destination to open
mail-links-external = This destination comes from the message sender. Opening it leaves Mailwoman; review the address before continuing.
mail-links-open = Open in a new tab
mail-links-compose = Review a new message
mail-links-warning-http = This address uses unencrypted HTTP.
mail-links-warning-address = This destination uses an IP address instead of a domain name.
mail-links-warning-international = This domain contains an internationalized name. Check its ASCII spelling carefully.
mail-links-warning-mismatch = The visible web address names a different host from the actual destination.
mail-links-warning-direction = The link text contains direction-changing characters that may disguise its address.

mail-outbox-uncertain = Delivery status unknown
mail-outbox-uncertain-note = Sending began, but delivery could not be confirmed. This message will not be resent automatically. Check Sent or confirm with the recipient before sending again.

mail-conversation-title = View conversation
mail-conversation-help = Browse this account's available conversation messages across folders. Opening a message does not change your folder selection.
mail-conversation-count = Showing { $loaded } of { $total } conversation messages.
mail-conversation-other-folder = Another folder
mail-conversation-loading = Loading conversation…
mail-conversation-missing = { $count } message(s) are no longer available.
mail-conversation-error = The conversation could not be loaded. Try again.
mail-conversation-more = Load more messages
mail-conversation-limit = This view is limited to { $count } messages.
mail-related-replies = Related replies
mail-related-forwards = Related forwards
mail-show-related-replies = Show related replies
mail-show-related-forwards = Show related forwards
mail-related-messages-more = This list reached the limit for saved message links.

mail-compose-request-delivery = Request delivery notifications
mail-compose-request-delivery-hint = Ask receiving mail servers to report delivery, failure, or delay. This does not request or prove that anyone read the message. Returned reports include headers, not the full body.
mail-compose-delivery-unavailable = Delivery notifications are unavailable or disabled by your administrator for this account. An explicitly requested notification will not be silently removed.

mail-compose-account-changed = This composition belongs to a different sign-in. Sign in to the correct account and reopen the draft.
mail-context-open-message = Open message
mail-context-open-new-tab = Open in a new tab
mail-delete-sender-title = Delete all messages from this sender
mail-delete-sender-help = Find this sender's messages across all folders and move them to Trash after confirmation.
mail-delete-sender-detail = Move { $count } messages from { $sender } to Trash? Messages already in Trash are excluded. You can undo this action.
mail-delete-sender-confirm = Move { $count } messages to Trash
mail-delete-sender-empty = There are no messages from this sender outside Trash.
mail-delete-sender-failed = Could not verify every matching message and its permissions. Nothing was moved; try again.
mail-context-open-folder = Open folder
mail-context-download = Download message
mail-context-refresh = Refresh folder
mail-context-folder-settings = Folder settings
mail-context-failed = The action could not be completed. Try again.
mail-sharing-unavailable = Folder sharing is unavailable or you no longer have permission to manage it.

mail-trash-cancelling = Stopping after the current request. Confirmed deleted: { $deleted }; skipped: { $skipped }; remaining: { $remaining }. Deletions already accepted cannot be undone.
mail-trash-already-running = Trash deletion is already running. Use its progress notification to stop future batches.

mail-context-search-sender = Search this sender
mail-context-search-subject = Search the same subject
mail-drag-too-many = Drag up to { $count } messages at a time. Select a smaller group before moving.

mail-subtab-reorder-help = Drag to reorder tabs, or press Ctrl+Shift+Left or Right on the active tab.

mail-compose-ribbon = Editor ribbon
mail-compose-ribbon-message = Message
mail-compose-labels-empty = No labels are available for this account.
mail-compose-ribbon-format = Format text
mail-compose-ribbon-insert = Insert
mail-compose-font = Font
mail-compose-font-size = Font size
mail-compose-font-inherit = Default
mail-compose-undo = Undo
mail-compose-redo = Redo
# The Undo / Redo tooltips; $shortcut is the platform key chord (Ctrl+Z, ⌘Z).
mail-compose-undo-tip = Undo ({ $shortcut })
mail-compose-redo-tip = Redo ({ $shortcut })
mail-workspace-limit = Close a tab before opening another. Up to 32 tabs can be retained.
mail-compose-private-storage-unavailable = Local draft recovery is unavailable for this session. Keep this editor open until you send or copy your message.
mail-offline-storage-unavailable = Offline changes are unavailable until this session has verified storage authority. Reconnect and sign in again.

mail-draft-status-idle = Not saved to account yet
mail-draft-status-pending = Unsaved changes
mail-draft-status-saving = Saving to Drafts…
mail-draft-status-saved = Saved to account Drafts
mail-draft-status-error = Draft was not saved. Your local recovery copy remains available.
mail-draft-status-uncertain = Checking Drafts for the saved copy.
mail-draft-status-conflict = Checking the server draft before retrying your changes.
mail-draft-status-unsupported = This account cannot currently confirm saves to its Drafts folder.
mail-draft-protected = Encrypted or decrypted quoted content is not saved as plaintext. Any earlier account draft remains until you explicitly discard it.
mail-draft-save-now = Save to Drafts
mail-draft-download = Download .eml
mail-draft-downloading = Preparing .eml…
mail-draft-download-failed = Could not download this draft as a message. Check the connection and try again.
mail-draft-import = Import .eml
mail-draft-importing = Opening .eml…
mail-draft-import-failed = Could not open this .eml file as a draft.
mail-draft-import-too-large = This .eml file exceeds the message import size limit.
mail-draft-attachment-open = Preview { $name } in a new tab
mail-draft-save-failed = Could not save this draft to your account. Check the composer before closing it.
mail-draft-uncertain = The account save has not been confirmed. Mailwoman is checking Drafts for the saved copy.
mail-draft-conflict = Another device changed this draft. Your edits have not overwritten its copy.
mail-draft-removed = This draft was removed from account Drafts. To keep editing, save it as a new draft.
mail-draft-cleanup-pending = The new draft was saved, but its previous copy could not be removed. Review Drafts before saving again.
mail-draft-account-list = Account drafts
mail-draft-loading = Loading account drafts…
mail-draft-close-recovery = Close and keep local recovery only
mail-draft-discard-account = Discard
mail-draft-discarding = Discarding draft…
mail-draft-discard-pending = Draft removal could not be confirmed. Its account record remains; retry Discard after reviewing the Drafts folder.
mail-draft-limit = This account already has 100 saved drafts. Discard an unwanted account draft before saving a new one.
mail-draft-quota-help = Up to 100 account drafts are retained. Discard removes the confirmed upstream copy before releasing its slot.
mail-draft-discard-confirm = Confirm draft removal
mail-draft-discard-confirm-detail = Permanently remove “{ $subject }” from account Drafts? Closing the composer instead keeps the draft.
mail-draft-discard-confirm-detail-untitled = Permanently remove this draft from account Drafts? Closing the composer instead keeps the draft.
# The discard confirmation dialog (t42): Keep editing is the safe default.
mail-draft-discard-title = Discard this draft?
mail-draft-keep-editing = Keep editing
mail-draft-discard-action = Discard
mail-draft-close-title = Discard unsaved changes?
mail-draft-close-protected = This message holds encrypted or decrypted content, so it is not saved as a draft. Closing it discards these changes. An earlier account draft, if any, stays in Drafts.
mail-draft-close-unstored = Drafts cannot be saved in this session, so closing this message discards it.

mail-workspace-view-mode = View arrangement
mail-workspace-tabs-help = Show one active view while keeping the other tabs open.
mail-workspace-side-by-side-help = Show two selected views next to each other. Drag a tab onto either view to replace it.
mail-workspace-stack-help = Show two selected views above and below each other. Drag a tab onto either view to replace it.
mail-workspace-masonry-side-by-side = Masonry side by side
mail-workspace-masonry-side-by-side-help = Tile all open views in staggered columns. Small screens show the active tab.
mail-workspace-masonry-stack = Masonry stacked
mail-workspace-masonry-stack-help = Tile all open views in staggered rows. Small screens show the active tab.
mail-workspace-view-first = First view
mail-workspace-view-second = Second view
mail-workspace-view-empty = Drag an open tab here to choose this view.

mail-popup-blocked = Allow pop-up windows for Mailwoman to detach this tab. Your tab remains here.
mail-popup-unavailable = The detached window could not be loaded. Your tab and unsaved changes remain in the main window. Try again after refreshing the app.
mail-popup-reattach = Reattach to main window
mail-popup-action-reattached = Returned to the main window to complete this action.
mail-popup-detached = This tab is open in a separate window. Closing that window returns it here.

mail-compose-from-custom = Another authorized address…
mail-compose-from-alias = From address for this message
mail-compose-from-alias-help = Use an alias you are authorized to send from. This changes only this draft; authorization is checked before sending.
mail-compose-from-refused = This address is not authorized for sending from this account.
mail-compose-from-unavailable = Could not prepare this From address. Your message has not been sent.
mail-compose-from-invalid = Enter one valid email address for the sender.

mail-compose-from-toggle = Show or hide the sender for this message

mail-compose-ribbon-security = Security
mail-compose-ribbon-delivery = Delivery
mail-compose-ribbon-recipients = Recipients
mail-compose-ribbon-message-type = Message type

mail-compose-recall-help = Cancel messages still held for undo or scheduled delivery. Messages already delivered cannot be recalled.
mail-compose-recall-loading = Checking queued messages…
mail-compose-recall-empty = No queued messages are available to cancel.
mail-compose-recall-failed = Could not confirm the queue status. Close and reopen this panel to refresh it before another action.

mail-compose-importance = Importance
mail-compose-importance-high = High
mail-compose-importance-normal = Normal
mail-compose-importance-low = Low

mail-insert-account-title = Insert account item
mail-insert-account-help = Attach a calendar export, contact business card, or original message from this account.
mail-insert-account-close = Close account item picker
mail-insert-account-kind = Item type
mail-insert-account-event = Calendar event (.ics)
mail-insert-account-calendar = Calendar (.ics)
mail-insert-account-contact = Contact business card (.vcf)
mail-insert-account-message = Original message (.eml)
mail-insert-account-search = Filter listed items
mail-insert-account-selection = Select an item
mail-insert-account-scope = Only items from the current account are listed. Original messages use the server export policy.
mail-insert-account-limited = Showing up to 100 items. Filtering searches this list only.
mail-insert-account-unavailable = No supported account exports are available.
mail-insert-account-empty = No matching items.
mail-insert-account-attach = Attach selected item
mail-insert-account-loading = Loading account item…
mail-insert-account-error = The item could not be attached. Check your access and export policy, then try again. Large calendars may need individual event exports.

mail-compose-html-source = HTML source
mail-editor-clear-format = Clear formatting
mail-compose-format-html = HTML
mail-compose-html-visual = Visual editor
mail-compose-html-split-preview = Split preview
mail-compose-html-preview-pane = HTML preview
mail-compose-html-help = Edit HTML directly. Only supported email formatting is saved and sent; scripts, external images, and unsafe markup are removed.
mail-compose-html-processing = Preparing safe HTML…
mail-compose-html-failed = The HTML could not be prepared. Edit it or try again before saving or sending.

mail-compose-check-names = Check names
mail-compose-check-names-help = Resolve exact names from your loaded contacts and check address formatting. This does not verify mailbox delivery.
mail-compose-names-unresolved = Choose a full email address for these unresolved or ambiguous names: { $names }
mail-compose-names-checked = Recipient formatting checked; { $count } contact name(s) resolved. Mailbox delivery has not been verified.

mail-compose-ribbon-table = Table
# Captions of the composer ribbon's 3-row groups (t38); also the folded group's dropdown text.
mail-compose-group-clipboard = Clipboard
mail-compose-group-paragraph = Paragraph
mail-compose-group-editing = Editing
mail-compose-group-view = View
mail-compose-dark-background = Dark background
mail-compose-dark-background-help = Show the message on a dark background while you write. Only your screen changes: the message is sent without a background colour.
mail-compose-group-assist = Writing assistant
mail-editor-counts = Editor statistics
mail-editor-words = { $count ->
    [one] { $count } word
   *[other] { $count } words
}
mail-editor-paragraphs = { $count ->
    [one] { $count } paragraph
   *[other] { $count } paragraphs
}
mail-editor-characters = { $count ->
    [one] { $count } character
   *[other] { $count } characters
}
mail-editor-selection-required = Select suitable text or table cells before using this action.
mail-editor-clipboard-unavailable = Clipboard access was unavailable. Use your browser’s Copy, Cut or Paste shortcut.
mail-editor-selection-changed = The selection changed. Select the intended text and try again.
mail-editor-clipboard = Clipboard and formatting
mail-editor-copy = Copy
mail-editor-cut = Cut
mail-editor-paste = Paste
mail-editor-copy-format = Copy formatting
mail-editor-apply-format = Apply formatting
mail-editor-style = Paragraph style
mail-editor-text-color = Font color
mail-editor-clear-color = Default color
mail-editor-highlight = Highlight
mail-editor-clear-highlight = Clear highlight
mail-editor-paragraph = Paragraph options
mail-editor-alignment = Alignment
mail-editor-line-height = Line height
mail-editor-space-before = Space before
mail-editor-space-after = Space after
mail-editor-indent = Indent
mail-editor-shading = Paragraph shading
mail-editor-clear-shading = Clear shading
mail-editor-case = Change case
mail-editor-sort = Sort selected paragraphs
mail-editor-sort-alpha = Alphabetical
mail-editor-sort-numeric = Numeric order
mail-editor-table-rows = Table rows
mail-editor-table-columns = Table columns
mail-editor-table-insert = Insert table
mail-editor-table-limits = Up to 20 rows, 10 columns and 200 cells per table; at most 10 tables. Nested tables are not supported.
mail-editor-table-row-before = Row above
mail-editor-table-row-after = Row below
mail-editor-table-row-delete = Delete row
mail-editor-table-column-before = Column before
mail-editor-table-column-after = Column after
mail-editor-table-column-delete = Delete column
mail-editor-table-merge = Merge cells
mail-editor-table-split = Split cell
mail-editor-table-header = Toggle header row
mail-editor-table-delete = Delete table
mail-editor-table-shading = Cell shading
mail-editor-find-replace = Find and replace
mail-editor-find = Find text
mail-editor-replacement = Replace with
mail-editor-match-case = Match case
mail-editor-previous = Previous match
mail-editor-next = Next match
mail-editor-replace = Replace selected match
mail-editor-replace-all = Replace all matches
mail-editor-matches = { $count } matches (up to 1,000)
mail-editor-select-all = Select all
mail-editor-clear-selection = Clear selection
mail-editor-history = Undo history
mail-editor-undo-groups = Undo last { $count } change groups
mail-editor-zoom = Editor zoom
mail-editor-markers = Paragraph marks
mail-editor-style-normal = Normal
mail-editor-style-no-spacing = No spacing
mail-editor-style-title = Title
mail-editor-style-subtitle = Subtitle
mail-editor-style-heading1 = Heading 1
mail-editor-style-heading2 = Heading 2
mail-editor-style-heading3 = Heading 3
mail-editor-style-heading4 = Heading 4
mail-editor-style-heading5 = Heading 5
mail-editor-style-heading6 = Heading 6
mail-editor-align-left = Left
mail-editor-align-center = Center
mail-editor-align-right = Right
mail-editor-align-justify = Justify
mail-editor-case-lower = lowercase
mail-editor-case-upper = UPPERCASE
mail-editor-case-title = Title Case
mail-editor-case-sentence = Sentence case

mail-editor-action-history = { $action } history
mail-editor-history-empty = No actions available
mail-editor-redo-groups = Redo { $count } changes
mail-compose-identities-failed = Sending identities could not be loaded. Close and reopen this draft to retry.

# First sync after sign-in (shown only when an empty folder could not be indexed).
mail-folders-loading = Loading folders…
mail-initial-sync-error = Your messages could not be synchronized yet.
mail-initial-sync-error-help = The connection to your mail server was interrupted. Try again, or ask your administrator to check the connection logs if this keeps happening.
mail-links-trusted = Trusted domain: opens without review
mail-links-trust-domain = Trust { $domain }
mail-links-trust-failed = The trusted domain could not be saved. Try again.
mail-focus-always-focused = Always move to Focused
mail-focus-always-other = Always move to Other
mail-focus-moved-focused = Messages from { $sender } now go to Focused.
mail-focus-moved-other = Messages from { $sender } now go to Other.
mail-focus-save-failed = The Focused inbox choice for this sender could not be saved. Try again.

mail-context-search-domain = Search messages from this domain

mail-loading-mailbox = Loading { $name }…
mail-user-folders = User folders
mail-context-hide-folder = Hide from sidebar
mail-folder-fallback = folder
mail-compose-clear-body = Clear message body
mail-compose-body-cleared = Message body cleared
mail-compose-body-clear-undo-changed = The body has changed since it was cleared. Use the editor's Undo to preserve your latest edits.
mail-selecting-range = Selecting messages…
mail-select-range-failed = Could not select the complete range. The messages or their order may have changed. Try selecting the range again.
mail-toast-deleting = { $count ->
    [one] Deleting 1 message…
   *[other] Deleting { $count } messages…
    }
mail-toast-archiving = { $count ->
    [one] Archiving 1 message…
   *[other] Archiving { $count } messages…
    }
mail-toast-marking-spam = { $count ->
    [one] Marking 1 message as spam…
   *[other] Marking { $count } messages as spam…
    }
mail-toast-moving = { $count ->
    [one] Moving one message to { $folder }…
   *[other] Moving { $count } messages to { $folder }…
    }
mail-toast-move-queueing = { $count ->
    [one] Queuing one message to move to { $folder }…
   *[other] Queuing { $count } messages to move to { $folder }…
    }
mail-toast-move-queued = { $count ->
    [one] Queued one message to move to { $folder }
   *[other] Queued { $count } messages to move to { $folder }
    }
mail-toast-move-partial = Moved { $count } of { $total } messages to { $folder }; { $failed } could not be moved
mail-undo-work-progress = { $total ->
    [one] Undoing changes to 1 message…
   *[other] Undoing changes to { $total } messages… { $done }/{ $total } restored
    }
mail-undo-working = Undoing change…
mail-undo-work-done = { $count ->
    [one] Undid changes to 1 message
   *[other] Undid changes to { $count } messages
    }
mail-undo-work-partial = Undid changes to { $count } of { $total } messages; { $failed } could not be undone
mail-undo-work-failed = { $count ->
    [one] Can't undo this message
   *[other] Can't undo these { $count } messages
    }

mail-send-copy-folder-unavailable = The selected sent-copy folder is unavailable. Choose another folder before sending.
mail-send-copy-failed = The message was accepted, but its sent copy could not be filed. Do not send it again.

mail-compose-attach-public-key = Attach my public key or certificate
mail-compose-include-hashes = Include SHA-256 hashes of attached files
mail-compose-hashes-pending = Calculating attachment hashes. Send when ready.
mail-compose-hashes-failed = Could not verify attachment bytes. Turn hashes off or retry by enabling them again.
mail-compose-crypto-pending = Encryption is updating. Please wait before sending.
mail-compose-public-key-unavailable = No current public key or certificate matches the sending address.
mail-compose-sent-copy = Save sent message in
mail-compose-sent-copy-default = Account default
folder-create = Create folder
folder-name = Folder name
folder-parent = Parent folder
folder-top-level = Top level
folder-created = Folder created.
folder-create-unavailable = Folder creation is unavailable for this account or parent folder.
folder-create-invalid = Choose a valid, unique folder name without hierarchy separators or control characters.
folder-create-failed = The folder could not be created. Refresh and try again.
folder-cleanup = Clean up folder…
folder-cleanup-title = Clean up { $name }
folder-cleanup-help = Find messages older than the chosen age. Review the count before deleting. Subfolders are excluded.
folder-cleanup-age = Older than
folder-age-days = Days
folder-age-weeks = Weeks
folder-age-months = Months
folder-age-years = Years
folder-cleanup-preview = Preview cleanup
folder-cleanup-confirm = Delete matching messages
folder-cleanup-permanent = Permanently delete { $count } matching messages. This cannot be undone.
folder-cleanup-trash = Move { $count } matching messages to Trash.
folder-cleanup-before = Received before { $date }
folder-cleanup-done = Cleaned up { $count } messages.

mail-from = Sender
mail-subject = Subject
mail-date = Date
mail-cancel = Cancel
mail-bulk-selected = { $count } conversations selected
mail-bulk-select-folder = Select all in { $folder }

mail-list-order = Message order
mail-list-order-newest = Newest first
mail-list-order-oldest = Oldest first
mail-list-order-sender = Sender
mail-list-order-subject = Subject
mail-list-order-error = The message order could not be saved.

mail-bulk-selection-load-failed = The full folder could not be selected. Check your connection and try again.
mail-privacy-bar = Message privacy
mail-privacy-trackers-allow = Allow trackers for this message
mail-privacy-trackers-block = Block trackers again
mail-privacy-images-loading = { $loaded }/{ $total } images shown · { $pending } loading
mail-privacy-images-failed = { $loaded }/{ $total } images shown · { $failed } failed
mail-privacy-images-loaded = { $loaded }/{ $total } images shown
mail-privacy-images-loading-failed = { $loaded }/{ $total } images shown · { $pending } loading · { $failed } failed
mail-reader-folder-title = Folder: { $folder }
mail-reader-folder-go = Stored in { $folder } · Go to folder
mail-reader-move-to = Move to…
mail-action-help-move = Move this message to another folder.

# Folder tree, folder menus and whole-folder actions
folder-ops-new-subfolder = New subfolder
folder-ops-mark-read = Mark all as read
folder-ops-this-folder = This folder
folder-ops-with-subfolders = Include subfolders
folder-ops-no-unread = No unread messages.
folder-ops-read-unavailable = You cannot change messages in this folder.
folder-ops-more = More
folder-ops-system-folder = A system folder cannot be changed this way.
folder-ops-sort-subfolders = Sort subfolders by
folder-ops-sort-folders = Sort folders by
folder-ops-sort-name = Name
folder-ops-sort-unread = Unread count
folder-ops-sort-total = Total count
folder-ops-sort-date = Last activity
folder-ops-sort-custom = Custom order
folder-ops-sort-asc = Ascending
folder-ops-sort-desc = Descending
folder-ops-delete-with-subfolders = Delete folder and subfolders
folder-ops-delete-unavailable = This folder cannot be deleted.
folder-ops-delete-tree-body = This permanently deletes { $folders } folders and the { $count } messages in them. This cannot be undone.
folder-ops-copy-all-menu = Copy all items to…
folder-ops-move-all-menu = Move all items to…
folder-ops-move-folder-menu = Move folder to…
folder-ops-move-up = Move up
folder-ops-move-down = Move down
folder-ops-move-unavailable = You cannot move this folder or its items.
folder-ops-move-duplicate = The destination already has a folder with this name.
folder-ops-move-folder-title = Move { $name }
folder-ops-move-folder-body = The folder moves with its subfolders and messages. Choose the folder it goes inside, or the top level.
folder-ops-move-here = Move here
folder-ops-moved-folder = Moved { $name }.
folder-ops-choose-folder = Choose a destination folder.
folder-ops-destination = Destination folder
folder-ops-include-subfolders = Include the messages of { $count } subfolders
folder-ops-copy-all-title = Copy all items of { $name }
folder-ops-move-all-title = Move all items of { $name }
folder-ops-copy-all-body = Adds { $count } messages to the destination folder. They stay where they are.
folder-ops-move-all-body = Moves { $count } messages to the destination folder. You can undo this afterwards.
folder-ops-copy-all = Copy items
folder-ops-move-all = Move items
folder-ops-undo = Undo
folder-ops-stop = Stop
folder-ops-marking = Marking { $name } as read…
folder-ops-marking-progress = Marking { $name } as read: { $done } of { $total }
folder-ops-marked = Marked { $count } messages in { $name } as read.
folder-ops-copying = Copying { $name }…
folder-ops-copying-progress = Copying { $name }: { $done } of { $total }
folder-ops-copied = Copied { $count } messages from { $name }.
folder-ops-moving = Moving { $name }…
folder-ops-moving-progress = Moving { $name }: { $done } of { $total }
folder-ops-moved = Moved { $count } messages from { $name }.
folder-ops-stopped = Stopped { $name } after { $count } of { $total } messages.
folder-ops-partial = { $count } of { $total } messages in { $name } were done; { $refused } were refused.
folder-ops-failed = { $name } could not be completed. Refresh and try again.
folder-ops-error-forbidden = You do not have the rights for this change.
folder-ops-error-exists = A folder with this name already exists there.
folder-ops-error-mailboxHasEmail = The folder still has messages.
folder-ops-error-notFound = The folder no longer exists.
folder-ops-error-failed = The change could not be made. Refresh and try again.
folder-ops-expand = Show subfolders of { $name }
folder-ops-collapse = Hide subfolders of { $name }

# Message menu additions
mail-context-reply = Reply
mail-context-reply-all = Reply all
mail-context-forward = Forward
mail-context-quick-print = Quick print
mail-context-copy = Copy
mail-context-copy-to-folder = Copy message to folder…
mail-context-copy-sender = Copy sender address
mail-context-copy-subject = Copy subject
mail-context-copy-link = Copy message link
mail-context-copied = Copied.
mail-context-copy-failed = Could not copy to the clipboard.
mail-context-print-failed = The message could not be printed.

mail-reply-images-title = Images from the original message
mail-reply-images-ask = Include the original message's images in this reply?
mail-reply-images-include = Include images
mail-reply-images-not-now = Not now
mail-reply-images-trust = Always trust { $domain }
mail-reply-images-loading = Adding images…
mail-reply-images-cancelled = Loading cancelled. Images were not added.
mail-reply-images-failed = The images could not be added.
mail-reply-images-retry = Load again
mail-image-cancel = Cancel
mail-compose-from-why-match = Sending from { $identity } because the message was sent to { $address }.
mail-compose-from-why-match-plus = Sending from { $identity } because the message was sent to { $address }, a plus address of it.
mail-compose-from-why-match-pattern = Sending from { $identity } because the message was sent to { $address }, which fits that identity's address pattern.
mail-compose-from-why-match-domain = Sending from { $identity } because the message was delivered to { $address }, an address at the same domain.
mail-compose-from-via = It matched the { $header } header.
mail-compose-from-why-ambiguous = Several identities match { $address }. Sending from { $identity }; pick another:
mail-compose-from-why-default = Sending from your default identity, { $identity }, because none matches the original recipients.
mail-compose-from-why-forced-default = Sending from your default identity, { $identity }, as set in your settings.
mail-compose-from-why-keep = Sending from { $identity }.
mail-compose-from-change = Change

reader-attachments-reason-encrypted = This message is encrypted. Its attachments appear after you unlock it.
reader-attachments-reason-list-missing = The attachment list for this message could not be loaded, so its attachments cannot be shown.
reader-attachments-reason-inline-only = This message's attachments ({ $count }) are inline images shown in the message itself.
reader-attachments-reason-unavailable-parts = { $count ->
    [one] One attachment of this message has no downloadable content and cannot be shown.
   *[other] { $count } attachments of this message have no downloadable content and cannot be shown.
  }
reader-attachments-reason-policy-blocked = Your attachment policy blocks downloading { $count ->
    [one] this attachment.
   *[other] these attachments.
  }
reader-attachments-reason-policy-unavailable = The attachment policy could not be checked, so attachments cannot be opened yet.

# Compose Drafts popup
mail-drafts-popup-count = { $count ->
    [one] 1 draft
   *[other] { $count } drafts
  }
mail-drafts-popup-search = Search by subject or recipient
mail-drafts-popup-tab-local = Local drafts
mail-drafts-popup-local-hint = Local drafts are kept in this browser only.
mail-drafts-popup-badge-account = Account
mail-drafts-popup-badge-local = Local
mail-drafts-popup-current = Open now
mail-drafts-popup-select = Select
mail-drafts-popup-select-all = Select all
mail-drafts-popup-clear = Clear
mail-drafts-popup-done = Done
mail-drafts-popup-selected = { $count } selected
mail-drafts-popup-select-row = Select { $subject }
mail-drafts-popup-open = Open
mail-drafts-popup-discard = Discard
mail-drafts-popup-discard-selected = Discard selected
mail-drafts-popup-more = More actions for { $subject }
mail-drafts-popup-retry = Retry
mail-drafts-popup-load-failed = Account drafts could not be loaded.
mail-drafts-popup-empty-account = No account drafts
mail-drafts-popup-no-match = No drafts match “{ $query }”
mail-drafts-popup-discarding = Discarding…
mail-drafts-popup-row-failed = Could not be discarded. Its account copy remains.
mail-drafts-popup-confirm-title = { $count ->
    [one] Discard this draft?
   *[other] Discard { $count } drafts?
  }
mail-drafts-popup-confirm-account = Account drafts are removed from your account Drafts folder first, and their slot is released only once that removal is confirmed.
mail-drafts-popup-confirm-local = Local drafts are removed from this browser.
mail-drafts-popup-announce-done = { $count ->
    [one] 1 draft discarded
   *[other] { $count } drafts discarded
  }
mail-drafts-popup-announce-failed = { $done } discarded, { $failed } could not be discarded

mail-check-title = Check before sending
mail-check-intro = These may need a second look:
mail-check-invalid = Some recipient addresses look invalid: { $list }
mail-check-subject = The subject is empty.
mail-check-attachment = The message mentions an attachment, but nothing is attached.
mail-check-external = Recipients outside trusted domains: { $list }
mail-check-send-anyway = Send anyway
mail-check-review = Review
mail-check-remember = Don't ask again for these
mail-check-denied-invalid = Sending is blocked by your settings. Fix the invalid recipient addresses: { $list }
mail-check-denied-subject = Sending is blocked by your settings. Add a subject.
mail-check-denied-attachment = Sending is blocked by your settings. Attach the file you mention, or reword the message.
mail-check-denied-external = Sending is blocked by your settings. Outside trusted domains: { $list }
mail-alerts-label = Message problems
mail-alert-invalid = Invalid address: { $address }
mail-alert-subject = No subject
mail-recipient-chip-remove = Remove { $address }
mail-recipient-chips = Recipients in { $field }
mail-recipient-invalid-title = Not a valid email address
mail-recipient-chip-name = { $name }, { $address }. Enter for contact details, Backspace or F2 to edit, Delete to remove
mail-recipient-chip-name-invalid = { $address }, not a valid address. Enter to edit, Delete to remove
mail-recipient-added = Added { $name }
mail-recipient-removed = Removed { $name }
mail-recipient-removed-many = { $count ->
    [one] Removed { $count } recipient
   *[other] Removed { $count } recipients
}
mail-recipient-editing = Editing { $name }
mail-recipient-all-selected = { $count ->
    [one] { $count } recipient selected
   *[other] { $count } recipients selected
}
mail-external-line = { $count } outside trusted domains: { $domains }
mail-external-dismiss = Dismiss

# Composer status bar, collapsible header
mail-status-label = Composer status
mail-status-more = { $count } more notices
mail-status-more-label = More notices
mail-status-no-recipients = No recipients
mail-status-no-attachment = No attachment
mail-status-external = External: { $count }
mail-status-external-reviewed = External recipients reviewed
mail-status-external-review = Mark reviewed
mail-status-from-match = From { $identity }
mail-status-from-match-plus = From { $identity }
mail-status-from-match-pattern = From { $identity }
mail-status-from-match-domain = From { $identity }
mail-status-from-via = Replying from { $identity } because it matched { $header }
mail-status-from-ambiguous = From { $identity } (several match)
mail-status-from-default = From default identity
mail-status-from-forced-default = From default identity
mail-status-from-keep = From { $identity }
mail-status-held = { $count } queued
mail-status-storage = No local recovery
mail-status-protected = Not saved as plaintext
mail-status-saving = Saving…
mail-status-saved = Saved { $time }
mail-status-saved-full = Saved to account Drafts · { $time }
mail-status-not-saved = Draft not saved
mail-status-retry = Retry
mail-status-conflict = Changed on another device
mail-status-uncertain = Save not confirmed
mail-status-close-recovery = Close, keep recovery
mail-status-unsupported = Draft save unconfirmed
mail-compose-header = Message header
mail-header-label = Message header
mail-header-collapse = Collapse message header
mail-header-expand = Expand message header: { $summary }
mail-header-from-chip = From { $address }. Change sender
mail-header-expand-short = Expand message header (Alt+H)
mail-header-attachments =
    { $count ->
        [one] { $count } attachment
       *[other] { $count } attachments
    }
mail-compose-ribbon-pin = Always show ribbon (Ctrl+F1)
mail-compose-group-timing = Send timing
mail-compose-group-priority = Priority
mail-compose-group-receipts = Receipts and tracking
mail-compose-group-keys-files = Keys and files
mail-compose-group-sent-copy = Sent copy
mail-editor-style-quote = Quote
mail-editor-style-code = Code
mail-compose-ribbon-table-layout = Table layout
mail-compose-ribbon-picture = Picture
mail-editor-table-group-rows = Rows
mail-editor-table-group-columns = Columns
mail-editor-table-group-cells = Cells
mail-editor-table-row-height = Row height
mail-editor-table-column-width = Column width
mail-editor-table-size-auto = Auto
mail-editor-table-padding = Cell padding
mail-editor-table-padding-compact = Compact
mail-editor-table-padding-normal = Normal
mail-editor-table-padding-roomy = Roomy
mail-editor-table-align-left = Align cell left
mail-editor-table-align-center = Align cell centre
mail-editor-table-align-right = Align cell right
mail-picture-group-size = Size
mail-picture-group-arrange = Arrange
mail-picture-group-text = Text
mail-picture-group-style = Style
mail-picture-group-edit = Edit
mail-picture-width = Width
mail-picture-height = Height
mail-picture-lock = Keep proportions
mail-picture-reset-size = Original size
mail-picture-align-inline = In line with text
mail-picture-align-left = Align left
mail-picture-align-center = Centre
mail-picture-align-right = Align right
mail-picture-alt = Alt text
mail-picture-title = Title
mail-picture-border = Border
mail-picture-radius = Corners
mail-picture-none = None
mail-picture-round = Round
mail-picture-rotate-ccw = Rotate left
mail-picture-rotate-cw = Rotate right
mail-picture-flip-h = Flip horizontally
mail-picture-flip-v = Flip vertically
mail-picture-crop = Crop
mail-picture-crop-left = Left (%)
mail-picture-crop-top = Top (%)
mail-picture-crop-right = Right (%)
mail-picture-crop-bottom = Bottom (%)
mail-picture-crop-apply = Crop
mail-picture-replace = Replace
mail-picture-remove = Remove
mail-picture-failed-no-image = Select a picture first.
mail-picture-failed-no-source = This picture has no local copy to edit. Replace it instead.
mail-picture-failed-failed = The picture could not be changed.

# -- Message list: attachments, reply and forward navigation ------------------
mail-context-download-attachments = Download attachments
mail-context-download-named = Download { $name }
mail-context-download-all = Download all as ZIP
mail-context-loading-attachments = Loading attachments…
mail-context-attachments-failed = The attachments could not be loaded.
mail-context-searching = Looking for the message…
mail-context-go-reply = Go to reply
mail-context-go-forward = Go to forward
mail-context-reply-not-found = Reply not found
mail-context-forward-not-found = Forward not found
mail-no-recipients = (no recipients)
mail-attachment-downloaded = Downloaded { $name }
mail-attachment-download-failed = The download failed.
mail-attachments-zip-done = Downloaded { $count } attachments as a ZIP.
mail-attachments-zip-capped = The ZIP holds the first { $count } attachments; the limit is { $max } files or { $size }.
mail-focus-not-found = Message not found in { $folder }
mail-focus-go-to = Go to { $folder }
mail-nav-views-queues = Views and queues

mail-badge-unread = { $unread ->
    [one] { $unread } unread message
   *[other] { $unread } unread messages
  }
mail-badge-total = { $total ->
    [one] { $total } message in this folder
   *[other] { $total } messages in this folder
  }
mail-badge-both = { $unread ->
    [one] { $unread } unread message
   *[other] { $unread } unread messages
  } of { $total ->
    [one] { $total } in this folder
   *[other] { $total } in this folder
  }
mail-badge-drafts = { $total ->
    [one] Drafts: { $total } message
   *[other] Drafts: { $total } messages
  }
mail-badge-compact-hint = Folders other than the Inbox use a smaller badge. Change this under Settings, Folders and sidebar.
mail-badge-outbox = { $count ->
    [one] Outbox: { $count } message waiting to send
   *[other] Outbox: { $count } messages waiting to send
  }

# Per-message colour mode in the reader action row.
mail-color-menu = Message colors
mail-color-button = Message colors: { $mode }
mail-color-use-default = Use my default ({ $mode })
mail-color-make-default = Make this my default
mail-color-locked = Locked by your administrator
mail-color-confirm-title = Change your default message colors?
mail-color-confirm-body = Every message will use "{ $mode }" unless you change it for one message.
mail-color-confirm = Make default
mail-color-default-failed = Could not save your default message colors.

## Attachments of several messages, hand-set answered / forwarded marks
mail-bulk-download-attachments = Download attachments as ZIP
mail-context-download-selected-attachments = { $count ->
    [one] Download attachments of the selected message as ZIP
   *[other] Download attachments of { $count } selected messages as ZIP
}
mail-context-download-thread-attachments = Download all { $count } attachments of the conversation as ZIP
mail-attachments-zip-gathering = Collecting the attachments of { $count } messages…
mail-attachments-zip-unreadable = The attachments of { $count } messages could not be read and were left out.
mail-attachments-none = The selected messages have no attachments to download.
mail-attachments-zip-skipped = { $skipped ->
    [one] 1 file blocked by the attachment policy was left out.
   *[other] { $skipped } files blocked by the attachment policy were left out.
}
mail-attachments-zip-all-blocked = Nothing was downloaded: the attachment policy blocks all { $skipped } files.
mail-mark-answered = Mark as answered
mail-mark-unanswered = Mark as unanswered
mail-mark-forwarded = Mark as forwarded
mail-mark-not-forwarded = Mark as not forwarded
mail-toast-marked-answered = { $count ->
    [one] 1 message marked as answered
   *[other] { $count } messages marked as answered
}
mail-toast-marked-unanswered = { $count ->
    [one] 1 message marked as unanswered
   *[other] { $count } messages marked as unanswered
}
mail-toast-marked-forwarded = { $count ->
    [one] 1 message marked as forwarded
   *[other] { $count } messages marked as forwarded
}
mail-toast-marked-not-forwarded = { $count ->
    [one] 1 message marked as not forwarded
   *[other] { $count } messages marked as not forwarded
}

# Reader header badges
reader-badge-menu = Message badge
reader-badge-notable = Show only when notable
reader-badge-hide = Hide this badge
reader-badge-locked = Set by your administrator
reader-sanitized-short = Sanitized HTML
reader-sanitized-short-blocked = HTML blocked
reader-sanitized-short-clean = HTML clean
reader-sanitized-clean = Message HTML needed no changes
reader-sanitized-clean-detail = Nothing was removed or blocked from this message's HTML.
reader-sanitized-detail = The message HTML was sanitized before it was shown. Remote content follows your privacy settings.
reader-sanitized-counts = { $blocked } remote items blocked, { $trackers } tracking items.
reader-sanitized-remote = Remote content blocked
reader-sanitized-trackers = Tracking items
reader-sanitized-hosts = Remote hosts
reader-sanitized-always = Active content such as scripts stays disabled.

mail-draft-notice = This is a draft
mail-draft-preview-recovery = Recovery copy
mail-draft-forget-browser = Remove browser copy
mail-draft-discard-save-unconfirmed = Mailwoman could not verify removal from account Drafts. Your recovery copy is still available.
mail-draft-continue = Continue editing
mail-draft-delete = Delete draft
mail-draft-edit = Edit draft
mail-draft-edit-help = Open this draft in the composer to keep editing it
mail-draft-edit-failed = The draft could not be opened for editing

mail-toast-move-failed-reason = Could not move the messages ({ $reason }). Nothing was moved.
mail-toast-update-refused-reason = { $count ->
    [one] The server refused the move for one message: { $reason }
   *[other] The server refused the move for { $count } messages: { $reason }
}

mail-reply-draft-discard = Discard reply
mail-reply-draft-discard-title = Discard this reply?
mail-reply-draft-discard-detail = Permanently remove this reply in progress? This cannot be undone.

mail-mark-as = Mark as

mail-order-by = Order by
mail-list-order-locked = The message order is locked by your administrator.

mail-group-by = Group by

mail-list-group-none = No grouping

mail-list-group-received = Received date

mail-list-group-sent = Sent date

mail-list-group-sender = From

mail-list-group-subject = Subject

mail-list-group-importance = Importance

mail-list-group-size = Size

mail-list-group-locked = Message grouping is locked by your administrator.

mail-list-group-no-subject = (No subject)

mail-list-group-date-unknown = Unknown date

mail-list-group-priority-high = High importance

mail-list-group-priority-normal = Normal importance

mail-list-group-priority-low = Low importance

mail-list-group-size-tiny = Under 25 KB

mail-list-group-size-small = 25–100 KB

mail-list-group-size-medium = 100 KB–1 MB

mail-list-group-size-large = 1–10 MB

mail-list-group-size-huge = 10 MB and above

mail-list-order-sender-desc = Sender, Z to A

mail-list-order-subject-desc = Subject, Z to A

mail-list-order-sent-newest = Sent, newest first

mail-list-order-sent-oldest = Sent, oldest first

mail-list-order-importance = Importance, high first

mail-list-order-importance-asc = Importance, low first

mail-list-order-size = Size, largest first

mail-list-order-size-asc = Size, smallest first

mail-move-search = Search folders

mail-mark-finished = Mark as finished
mail-mark-not-finished = Mark as not finished

mail-follow-up-finished = Follow-up finished
mail-smart-archive = Smart Archive
mail-reader-loading = Loading message…
mail-smart-archive-strategy-sender = Folder of the latest email from this sender
mail-smart-archive-strategy-domain = Folder of the latest email from this sender domain
mail-smart-archive-strategy-conversation = Folder of the latest email in this conversation
mail-smart-archive-strategy-sender-frequency = Folder used most often for this sender
mail-smart-archive-default = Use preferred matching strategy
mail-smart-archive-review = Review the destination folders before filing these messages. A folder choice is required when several destinations match. You can undo the move afterwards.
mail-smart-archive-group =
    { $count ->
        [one] { $sender } · 1 message
       *[other] { $sender } · { $count } messages
    }
mail-smart-archive-choose = Choose a destination folder
mail-smart-archive-history =
    { $count ->
        [one] 1 matching message, latest { $date }
       *[other] { $count } matching messages, latest { $date }
    }
mail-smart-archive-no-history = No matching filed messages were found within the configured history limit. These are your fallback destinations.
mail-smart-archive-settings = Smart Archive settings
mail-smart-archive-enable = Enable Smart Archive in settings
mail-smart-archive-disabled = Smart Archive is disabled. Enable it in Settings to use sender-based filing.
mail-smart-archive-no-destination = No eligible Smart Archive destination was found. No messages were moved.
mail-smart-archive-folder-changed = A Smart Archive destination is no longer available. Review the folders and try again.
mail-smart-archive-done =
    { $count ->
        [one] Smart archived 1 message to { $folder }
       *[other] Smart archived { $count } messages to { $folder }
    }
mail-smart-archive-count =
    { $count ->
        [one] Smart archived 1 message
       *[other] Smart archived { $count } messages
    }
mail-smart-archive-skipped =
    { $count ->
        [one] Skipped 1 message without an eligible Smart Archive destination.
       *[other] Skipped { $count } messages without an eligible Smart Archive destination.
    }

mail-toast-follow-up-finished = Follow-up marked as finished

mail-mentions-me = Mentions me

mail-mentions-me-help = Search messages that mention one of your email addresses

mail-draft-view = View draft
mail-reply-draft-view = View reply

mail-attachment-warning-title = Attachment security warnings
mail-attachment-warning-help = These files may run code or disguise their type. Verify the sender and filename before opening them.

mail-compose-encrypted-storage-unavailable = Encrypted local recovery is unavailable. Keep this editor open or save the draft to the server before closing.

mail-folder-check-complete = Folder checked for new mail.

mail-reader-close-message = Close message

mail-draft-local-saved = Saved in this browser

mail-smart-archive-strategy-ai-context = Suggest using AI and message context…

mail-smart-archive-ai-review = AI context strategy: verify the suggested folder before archiving. Your ordinary archive confirmation preference does not bypass this review.

mail-smart-archive-ai-failed = The AI archive suggestion could not be completed. Check assistant availability, archiving permission and message-context sharing in Settings, then try again.

settings-bulk-actions-title = Bulk quick actions

settings-bulk-actions-help = Choose the order and placement of actions for selected messages in folders and search results. Presets for all matching messages are off by default. They apply to every result, including messages beyond the visible page. Mailbox permissions and administrator locks still apply.

settings-bulk-action-read = Mark read / unread

mail-bulk-all-archive = Archive all matching messages

mail-bulk-all-smart-archive = Smart Archive all matching messages

mail-bulk-all-delete = Delete all matching messages

mail-bulk-all-download = Download all matching messages

mail-bulk-all-read = Mark all matching messages read

mail-bulk-all-unread = Mark all matching messages unread

mail-bulk-all-spam = Mark all matching messages as spam

mail-bulk-matching-search = All results for “{ $query }”

mail-bulk-matching-folder = All messages in { $folder }

mail-bulk-all-prepare = Preparing matching messages… { $count } found

mail-bulk-all-confirm-title = Apply to every matching message?

mail-bulk-all-confirm-body = { $action } will affect all { $count } messages in { $scope }. Your current selection does not restrict this action.

mail-bulk-all-confirm = Apply to all { $count } messages

mail-bulk-all-running = { $action }: { $done } of { $total } messages processed

mail-bulk-all-cancel = Cancel remaining work

mail-bulk-all-cancelled = { $action } stopped after { $done } of { $total } messages. Completed changes retain their normal Undo action.

mail-bulk-all-result = { $action }: { $done } completed; { $failed } skipped or refused.

mail-bulk-all-changed = The folder, search, or matching messages changed. No action was started. Try again.

mail-bulk-all-no-results = There are no matching messages.

mail-bulk-all-unavailable = Could not capture every matching message. No action was started.

mail-bulk-all-download-started = Your download of all { $count } matching messages has started.

mail-bulk-all-download-failed = The complete matching-message download could not be prepared. No partial download was started.

mail-bulk-select-matching = Select all matching results

mail-selecting-all = Selecting all matching messages… { $count } found

mail-select-all-failed = Could not select every matching message. Your previous selection has been kept.

settings-mail-select-all-title = Select all behavior

settings-mail-select-all-help = Choose what Ctrl+A or Command+A selects in mail. Inputs and editors keep their normal text selection behavior.

settings-mail-select-all-mode = Select all target

settings-mail-select-all-mode-help = Context-aware selects matching list messages or the full open message text, according to the active pane.

settings-mail-select-all-context = Context-aware

settings-mail-select-all-list = Matching messages in the list

settings-mail-select-all-message = Open message text

settings-mail-select-all-native = Browser default

settings-mail-select-all-hovered = Prefer the pane under the pointer

settings-mail-select-all-hovered-help = In context-aware mode, prefer the visible list or message under the pointer. Otherwise use the focused pane, then the open message or list.

mail-bulk-all-download-native = Downloading all matching messages is not available in this desktop or mobile app yet. Open this mailbox in your browser.

mail-smart-archive-do-not-archive = Do not archive
mail-smart-archive-keep = Keep messages
mail-smart-archive-include-messages = Messages to archive in this group
mail-smart-archive-message-number = Message { $number }
mail-smart-archive-scan-limited = The history scan reached its limit in { $count } folders. More matching history may exist. Review this choice before archiving.
mail-smart-archive-scan-unavailable = History could not be verified in { $count } folders. No complete no-match conclusion can be drawn; choose a destination or keep these messages.
mail-smart-archive-scan-days = This search considered the last { $days } days of history.
mail-smart-archive-planning = Checking filing history for Smart Archive…
mail-smart-archive-rule-body-unavailable = A saved body-content rule could not be evaluated because the complete message body was unavailable. Choose a destination explicitly or keep this message.
mail-smart-archive-rule-destination-unavailable = A saved rule's destination is no longer eligible. Choose another destination explicitly or keep this message.

mail-smart-archive-remember-sender = Remember this choice for sender { $sender }
mail-smart-archive-remember-sender-help = Save an enabled rule for this exact sender in this mailbox only. It will be checked before older rules. This is optional; no rule is learned unless you select it.
mail-smart-archive-remember-failed = The rule could not be saved. No messages were archived. Retry, or clear Remember this choice to continue without saving a rule.
mail-drafts-dup-label = Duplicate drafts
mail-drafts-dup-notice = Copies of other drafts (same content, no recipients): { $count }
mail-drafts-dup-review = Move to Trash…
mail-drafts-dup-keep = Keep all
mail-drafts-dup-title = Move copies to Trash? ({ $count })
mail-drafts-dup-body = One copy of each draft stays: the one saved to your account, otherwise the newest. The others go to Trash, where you can restore them. Nothing is moved unless you confirm.
mail-drafts-dup-confirm = Move to Trash
mail-drafts-dup-done = Copies moved to Trash: { $count }
mail-drafts-dup-failed = Could not move the copies to Trash. They are still in Drafts.
mail-draft-save-copy = Save as copy
mail-draft-save-copy-busy = Saving copy…
mail-draft-save-copy-done = Copy saved. You are now editing the copy; the original keeps its last saved state.
mail-draft-save-copy-failed = The copy is kept in this browser but could not be saved to your account yet. The original draft is unchanged.
mail-compose-recent-recipient = Recent
mail-compose-close-match = Close match
