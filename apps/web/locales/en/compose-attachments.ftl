# The attachment list of the composer (components/compose/attachments): summary line, row
# controls, context menus, rename, announcements, archive download and the Properties dialog.
# Checksum strings are not here: they are in file-hash.ftl.


# Summary line above the rows.
compose-attachments-list-label = Attachments
compose-attachments-summary-label = Attachment summary
compose-attachments-summary =
    { $count ->
        [one] { $count } file
       *[other] { $count } files
    } · { $size } of { $limit }
compose-attachments-summary-at-least =
    { $count ->
        [one] { $count } file
       *[other] { $count } files
    } · at least { $size } of { $limit }
compose-attachments-summary-inline = Images in the body: { $count } ({ $size })
compose-attachments-limit-near = Close to the { $limit } message limit.
compose-attachments-limit-over = Over the { $limit } message limit; sending will be refused.
compose-attachments-row-over = Larger than the { $limit } message limit on its own.
compose-attachments-size-unknown = size unknown
compose-attachments-selected = Selected: { $count } · { $size }
compose-attachments-clear-selection = Clear selection
compose-attachments-view-chips = Compact view
compose-attachments-view-list = List view

# Row controls.
compose-attachments-select-row = Select { $name }
compose-attachments-remove-row = Remove { $name }
compose-attachments-row-menu = Actions for { $name }
compose-attachments-list-menu = Attachment list actions
compose-attachments-menu-label = Attachment actions

# Menu items.
compose-attachments-menu-open = Open
compose-attachments-menu-download = Download
compose-attachments-menu-archive = Download all as archive
compose-attachments-menu-archive-cancel = Cancel download
compose-attachments-menu-download-selected = Download selected as archive
compose-attachments-menu-rename = Rename…
compose-attachments-menu-replace = Replace file…
compose-attachments-menu-copy-name = Copy name
compose-attachments-menu-copy-names = Copy names
compose-attachments-menu-move = Move
compose-attachments-menu-move-selection = Move selection
compose-attachments-menu-move-earlier = One place earlier
compose-attachments-menu-move-later = One place later
compose-attachments-menu-move-first = To the start
compose-attachments-menu-move-last = To the end
compose-attachments-menu-sort = Sort all
compose-attachments-menu-sort-selection = Sort selection
compose-attachments-menu-sort-name-asc = Name, A to Z
compose-attachments-menu-sort-name-desc = Name, Z to A
compose-attachments-menu-sort-size-asc = Size, smallest first
compose-attachments-menu-sort-size-desc = Size, largest first
compose-attachments-menu-sort-type-asc = Type, A to Z
compose-attachments-menu-sort-type-desc = Type, Z to A
compose-attachments-menu-sort-added = Order added
compose-attachments-menu-sort-added-unavailable = Not every file records when it was added.
compose-attachments-menu-sort-reverse = Reverse the order
compose-attachments-menu-view = View
compose-attachments-menu-attach = Attach files…
compose-attachments-menu-select = Select
compose-attachments-menu-select-all = Select all
compose-attachments-menu-remove = Remove
compose-attachments-menu-remove-all = Remove all
compose-attachments-menu-remove-selected = Remove selected
compose-attachments-menu-properties = Properties…

# Why a menu item is disabled (tooltips).
compose-attachments-reason-at-start = Already first.
compose-attachments-reason-at-end = Already last.
compose-attachments-reason-single = There is only one file.
compose-attachments-reason-all-selected = Every file is selected.
compose-attachments-reason-unavailable = Not available for this file right now.
compose-attachments-reason-download-off = Downloads are turned off by policy.
compose-attachments-reason-nothing-to-archive = No file may be downloaded.

# Rename.
compose-attachments-rename-label = New name for { $name }
compose-attachments-rename-refused-empty = Enter a name.
compose-attachments-rename-refused-control = The name contains a control character.
compose-attachments-rename-refused-separator = The name cannot contain / or \.
compose-attachments-rename-refused-reserved = The name cannot contain : * ? " < > |
compose-attachments-rename-refused-bidi = The name contains a text-direction character that can hide the real extension.
compose-attachments-rename-refused-long = The name is longer than { $max } bytes.
compose-attachments-rename-refused-blocked = This name is not allowed by the attachment policy.
compose-attachments-rename-extension-warning = Changing the extension does not convert the file. The type stays { $type }.
compose-attachments-rename-extension-keep = Keep { $extension }
compose-attachments-rename-extension-change = Change to { $extension }
compose-attachments-rename-extension-remove = Remove the extension

# Announcements (live region) and toasts.
compose-attachments-renamed = Renamed { $old } to { $new }.
compose-attachments-renamed-duplicate = Another file in the list has this name.
compose-attachments-renamed-flagged = The attachment policy flags this name.
compose-attachments-stale = The list changed; nothing was done.
compose-attachments-moved = { $name } moved to position { $position } of { $total }.
compose-attachments-moved-block = Selection moved to positions { $from } to { $to } of { $total }.
compose-attachments-sorted = Sorted: { $order }.
compose-attachments-sorted-selection = Selection sorted: { $order }.
compose-attachments-reversed = Order reversed.
compose-attachments-removed = Removed { $name }.
compose-attachments-removed-count = Files removed: { $count }.
compose-attachments-selected-count = Selected: { $count }.
compose-attachments-selection-cleared = Selection cleared.
compose-attachments-undo = Undo
compose-attachments-undone = Undone.
compose-attachments-undo-stale = The list changed; nothing was undone.
compose-attachments-copied = Copied.
compose-attachments-copy-failed = Could not copy to the clipboard.
compose-attachments-replaced = Replaced { $old } with { $new }.
compose-attachments-replace-failed = Could not upload { $name }; the file was kept.
compose-attachments-replace-refused-empty = { $name } is empty.
compose-attachments-replace-refused-size = { $name } is larger than { $limit }.
compose-attachments-replace-refused-blocked = { $name } is not allowed by the attachment policy.

# Archive download.
compose-attachments-archive-busy = Preparing the download…
compose-attachments-archive-done = Files saved in { $name }: { $count }.
compose-attachments-archive-single = Saved { $name }.
compose-attachments-archive-left-out = Left out by the attachment policy: { $count }.
compose-attachments-archive-refused-files = More than { $max } files; nothing was downloaded.
compose-attachments-archive-refused-bytes = More than { $size } in total; nothing was downloaded.
compose-attachments-archive-refused-none = No file may be downloaded; nothing was saved.
compose-attachments-archive-failed-file = Could not read { $name }; nothing was saved.
compose-attachments-archive-failed = The download failed; nothing was saved.
compose-attachments-archive-cancelled = Download cancelled.

# Properties dialog.
compose-attachments-props-title = Attachment properties
compose-attachments-props-title-selection = Properties of the selection ({ $count })
compose-attachments-props-name = Name
compose-attachments-props-size = Size
compose-attachments-props-size-value = { $size } ({ $bytes } bytes)
compose-attachments-props-size-at-least = at least { $size }
compose-attachments-props-encoded = Size in the message
compose-attachments-props-encoded-value = about { $size } (estimate)
compose-attachments-props-type = Declared type
compose-attachments-props-types = Types
compose-attachments-props-kind = Kind
compose-attachments-props-kind-attachment = Attachment
compose-attachments-props-position = Position
compose-attachments-props-position-value = { $position } of { $total }
compose-attachments-props-storage = Storage
compose-attachments-props-storage-local = Staged on this device until online
compose-attachments-props-storage-server = Stored on the server
compose-attachments-props-policy = Attachment policy
compose-attachments-props-policy-allowed = Allowed
compose-attachments-props-policy-flagged = Flagged
compose-attachments-props-policy-blocked = Blocked
compose-attachments-props-policy-unknown = Not available
compose-attachments-props-source = Source
compose-attachments-props-source-upload = Uploaded from this device
compose-attachments-props-source-drop = Dropped
compose-attachments-props-source-paste = Pasted
compose-attachments-props-source-forward = Forwarded from { $subject }
compose-attachments-props-source-forward-plain = Forwarded from a message
compose-attachments-props-source-message = From the message { $subject }
compose-attachments-props-source-message-plain = From a message
compose-attachments-props-source-missing = a message that is no longer available
compose-attachments-props-source-cloud = From Nextcloud
compose-attachments-props-source-replace = Replaced file
compose-attachments-props-source-import = Imported draft
compose-attachments-props-source-none = Not recorded
compose-attachments-props-source-open = Open that message
compose-attachments-props-added = Added
compose-attachments-props-detected = Detected type
compose-attachments-props-detected-none = Not recognised
compose-attachments-props-detected-zip = ZIP archive or Office document
compose-attachments-props-detected-exe = Windows program or library
compose-attachments-props-mismatch = The content does not match the extension { $extension }.
compose-attachments-props-dimensions = Dimensions
compose-attachments-props-dimensions-value = { $width } × { $height } pixels
compose-attachments-props-show-details = Show details
compose-attachments-props-details-loading = Reading the file…
compose-attachments-props-details-failed = Could not read the file.
compose-attachments-props-count = Number of files
compose-attachments-props-files = Files
compose-attachments-props-close = Close
