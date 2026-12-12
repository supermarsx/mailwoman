# Drag-and-drop arrangement of folders (sidebar and Settings > Folders and sidebar).
folder-dnd-moved = Folder moved: { $name }
folder-dnd-moved-many = { $count } folders moved
folder-dnd-undo = Undo
folder-dnd-cancel = Cancel
folder-dnd-handle = Drag { $name } to move it
folder-dnd-locked-hint = The folder order is fixed by your administrator.
folder-dnd-forced-hint = Pinned by your administrator. It cannot be moved or unpinned.
folder-dnd-disabled-hint = Folder drag and drop is turned off.
folder-dnd-system-hint = System folders cannot be moved.
folder-dnd-pinned-group = Pinned
folder-dnd-top-level = Move to top level
folder-dnd-problem-disabled = Moving folders is turned off.
folder-dnd-problem-locked = The folder order is fixed by your administrator.
folder-dnd-problem-self = A folder cannot be moved into itself.
folder-dnd-problem-descendant = A folder cannot be moved into one of its own subfolders.
folder-dnd-problem-system = System folders cannot be moved here.
folder-dnd-problem-no-children = That folder cannot contain subfolders.
folder-dnd-problem-nesting-off = Your administrator does not allow nesting folders.
folder-dnd-problem-depth = That would nest folders too deeply.
folder-dnd-problem-forced = This folder is pinned by your administrator.
folder-dnd-problem-unknown = That folder is no longer there.
folder-dnd-problem-noop = The folder is already there.
folder-dnd-problem-collision = A folder named { $name } already exists there. Rename it first.
folder-dnd-problem-server = The server did not move { $name }. Nothing was changed.
folder-dnd-announce-up = { $name } moved up
folder-dnd-announce-down = { $name } moved down
folder-dnd-announce-indent = { $name } moved into the folder above
folder-dnd-announce-outdent = { $name } moved up one level
folder-dnd-nest-title = Move { $name } here?
folder-dnd-nest-title-many = Move { $count } folders here?
folder-dnd-nest-body = Choose whether this changes the folder on the mail server or only how this app shows it.
folder-dnd-nest-legend = How to move it
folder-dnd-nest-local = Only arrange in this app
folder-dnd-nest-local-help = A view only. The folder stays where it is on the server and in other mail apps.
folder-dnd-nest-server = Move on the server
folder-dnd-nest-server-help = Changes the folder everywhere, in every mail app that uses this account.
folder-dnd-nest-remember = Remember my choice
folder-dnd-nest-confirm = Move
folder-dnd-arranged-only = Arranged only in this app
folder-dnd-arranged-only-help = Its place on the server is different: { $path }
folder-dnd-apply-server = Apply on server
folder-dnd-reset = Reset order to default
folder-dnd-reset-done = Folder order reset
folder-dnd-move-to = Move { $name } to...
folder-dnd-layout-link = Folder layout
folder-dnd-reorder-enable = Rearrange folders by dragging
folder-dnd-nest-mode = When I nest a folder
folder-dnd-nest-mode-ask = Ask me
folder-dnd-nest-mode-server = Move on the server
folder-dnd-nest-mode-local = Only arrange in this app
folder-dnd-new-placement = New folders appear
folder-dnd-new-placement-end = After their siblings
folder-dnd-new-placement-alphabetical = In alphabetical order
folder-dnd-handles = Show drag handles
folder-dnd-handles-hover = On hover
folder-dnd-handles-always = Always
folder-dnd-arrange-title = Arrange folders
folder-dnd-arrange-help = Drag a folder to reorder it, drop it on another folder to nest it, or use Alt and the arrow keys on a focused folder.
folder-dnd-admin-locked = Set by your administrator
folder-dnd-arrange-menu = Move to…
folder-star-add = Star folder
folder-star-remove = Unstar folder
folder-star-starred = Starred
folder-star-toggle = Star { $name }
folder-star-only = Show starred only
folder-star-only-help = Shows only starred folders and the folders that contain them.
folder-dnd-indent = Move { $name } into the folder above
folder-dnd-outdent = Move { $name } up one level
folder-dnd-more-actions = Arrange
folder-dnd-selected-move = Move selected to…
folder-dnd-locked-row = Locked
folder-dnd-lock-order = Lock user folder order
folder-dnd-unlock-order = Unlock user folder order
folder-dnd-order-help = Keep the current folder arrangement. Unlock it to move or sort folders. New folders appear after their siblings.
folder-dnd-order-locked-hint = Your folder order is locked. Unlock it to rearrange folders.
folder-dnd-lock-position = Lock folder position
folder-dnd-unlock-position = Unlock folder position
folder-dnd-position-heading = Position
folder-dnd-position-help = Keep this folder in its current place among its siblings when you sort or rearrange other folders.
folder-dnd-position-locked-hint = This folder’s position is locked.
folder-dnd-problem-position-locked = This move would change a locked folder’s position.
folder-dnd-problem-pin = Pinned folders stay above the others. Unpin it first to move it there.

folder-dnd-handle-hint = Drag to move this folder
folder-pinned-group = Pinned
folder-pinned-unpin-zone = Drop here to unpin

settings-folders-subscribe-selected = Subscribe
settings-folders-unsubscribe-selected = Unsubscribe
settings-folders-delete-selected = Delete…
settings-folders-subscribed = { $count ->
    [one] Subscribed to { $count } folder
   *[other] Subscribed to { $count } folders
}
settings-folders-unsubscribed = { $count ->
    [one] Unsubscribed from { $count } folder
   *[other] Unsubscribed from { $count } folders
}
settings-folders-subscribe-partial = Changed { $done } folders; { $failed } could not be changed.
settings-folders-subscribe-failed = The subscriptions could not be changed.
settings-folders-bulk-delete-none = None of the selected folders can be deleted (system folders and folders you may not delete are skipped).
settings-folders-bulk-delete-title = { $count ->
    [one] Delete { $count } folder?
   *[other] Delete { $count } folders?
}
settings-folders-bulk-delete-body = { $folders ->
    [one] { $folders } folder and the { $messages } messages in it will be deleted. This cannot be undone.
   *[other] { $folders } folders (with their subfolders) and the { $messages } messages in them will be deleted. This cannot be undone.
}
settings-folders-bulk-delete-confirm = { $count ->
    [one] Delete { $count } folder
   *[other] Delete { $count } folders
}
settings-folders-bulk-delete-list = Folders to delete
settings-folders-bulk-delete-skipped = { $count } selected folders are skipped because they cannot be deleted: { $names }
settings-folders-bulk-delete-done = { $count ->
    [one] Deleted { $count } folder
   *[other] Deleted { $count } folders
}
settings-folders-bulk-delete-partial = Deleted { $done } folders. Not deleted: { $names }
settings-folders-bulk-delete-failed = Nothing was deleted. Not deleted: { $names }

# Selection bar and bulk empty
folder-bar-label = Actions for the selected folders
folder-bar-empty = Empty…
folder-bar-mark-read = Mark all read
folder-bar-pin = Pin
folder-bar-unpin = Unpin
folder-bar-star = Star
folder-bar-unstar = Unstar
settings-folders-bulk-empty-title = { $count ->
    [one] Empty { $count } folder?
   *[other] Empty { $count } folders?
}
settings-folders-bulk-empty-counting = Counting the messages in each folder…
settings-folders-bulk-empty-body = { $total } messages in { $folders } folders will be removed: { $toTrash } move to Trash and can be undone, { $permanent } are deleted for good and cannot be brought back. Subfolders are not touched.
settings-folders-bulk-empty-confirm = Empty the folders
settings-folders-bulk-empty-list = Folders to empty
settings-folders-bulk-empty-to-trash = { $count } messages move to Trash
settings-folders-bulk-empty-permanent = { $count } messages are deleted for good
settings-folders-bulk-empty-progress = { $done } of { $of } folders done, { $messages } messages processed. Now: { $name }
settings-folders-bulk-empty-skip-search = a saved search, skipped
settings-folders-bulk-empty-skip-unsupported = this account cannot empty it, skipped
settings-folders-bulk-empty-skip-permanent-denied = would be deleted for good, which the administrator has turned off, skipped
settings-folders-bulk-empty-undo-label = Emptied { $count } folders ({ $messages } messages)
settings-folders-bulk-empty-skip-empty = already empty, skipped
settings-folders-bulk-empty-skip-count-failed = could not be counted, skipped
settings-folders-bulk-empty-fail-refused = the server refused part of it; { $remaining } messages remain
settings-folders-bulk-empty-fail-stopped = stopped; { $remaining } messages remain
settings-folders-bulk-empty-fail-uncertain = the result of the last batch is unknown; check the folder
settings-folders-bulk-empty-done = Emptied { $count } folders, { $messages } messages
settings-folders-bulk-empty-partial = Emptied { $done } folders; { $failed } failed. See the list.

settings-folders-select-user = Select all user folders

settings-folders-bulk-delete-subfolders = Also delete the subfolders of each folder
settings-folders-bulk-delete-subfolders-off = Only the selected folders are deleted. A folder that still has a subfolder outside the selection is kept.
settings-folders-bulk-delete-refused-legalHold = { $count ->
    [one] Not deleted because the account is under a legal hold: { $names }
   *[other] Not deleted because the account is under a legal hold ({ $count } folders): { $names }
}
settings-folders-bulk-delete-refused-processingRestricted = { $count ->
    [one] Not deleted because processing of the account is restricted: { $names }
   *[other] Not deleted because processing of the account is restricted ({ $count } folders): { $names }
}
settings-folders-bulk-delete-partial-done = Deleted { $done } folders.
settings-folders-bulk-delete-others = Also not deleted: { $names }
