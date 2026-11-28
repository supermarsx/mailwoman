# Context menus and selection actions

## Context menu layout

`ui.contextMenus` is a global/domain/user string-list setting, empty by default.
An administrator can set a default and lock it using the regular configuration
controls. Users edit **Settings → Shortcuts → Context menus** and can restore
administrator inheritance. A user edit preserves the other currently effective
menu preferences in the same list.

Entries are sparse, ordered paths such as `show:message/reply`,
`hide:message/trash`, and `hide:folder/more/delete-folder`. Listed `show:`
items move before unspecified siblings; `hide:` removes an item. Unspecified
commands retain their original visibility and relative order. Child segments
encode command IDs with URI percent encoding, for example
`show:message/smart-archive/smart-archive%3Asender`. Dynamic folder/tag/file
choices are omitted from the visual editor.

The native registry rejects duplicate paths, unknown menu families, malformed
modes, more than 256 entries, entries over 256 bytes and paths deeper than five
item levels. Preferences only filter and reorder actions already admitted by
the caller. They cannot enable disabled actions, restore feature-disabled
commands or bypass mailbox permissions. Form and radio-choice dropdowns keep
their normal behavior. There are no additional settings links in context menus.

## Bulk selection actions

`mail.bulkActions` controls ordered `quick:<id>` and `more:<id>` commands in
selection toolbars. It supports global/domain/user defaults and administrator
locks. Each command can appear at most once. The default puts existing selected
message actions on the toolbar and Properties in More; whole-folder `all-*`
presets are omitted. A user custom layout does not automatically add Smart
Archive. Hidden or reordered commands keep the same feature and mailbox-rights
checks, confirmations, progress reporting and undo behavior.

## Select-all keyboard behavior

`mail.selectAllMode` is a global/domain/user enum with `context` (default),
`list`, `message` and `native`. `mail.selectAllPreferHovered` defaults to true
and chooses the hovered mail surface in context mode. Administrator defaults
and locks apply to both. Editable fields retain normal browser text selection;
these preferences do not bypass list-selection limits or message access checks.


## Smart Archive rules and history

Saved Smart Archive rules (`mail.smartArchive.rules`) are ordered, with the first matching enabled rule taking priority. Every rule names its exact account ID and storage authority so a folder ID from another linked source cannot be applied accidentally. Sender address, exact sender domain, subject text and complete body text are literal, case-insensitive AND criteria. Message previews never satisfy a complete-body rule. An unavailable body requires review before any weaker fallback can be selected.

Users and administrators can add, edit, disable, reorder or remove up to 100 rules. A rule can archive to an eligible custom folder, explicitly choose the normal Archive folder, or skip archiving. Default and special-use folders remain excluded from inferred destinations. New rules are placed first; editing preserves the existing priority, with the mailbox and storage source shown explicitly. Automatically remembering a review choice requires an explicit choice of criteria; no rule is learned silently.


`mail.smartArchive.historyLimit` defaults to 1000 metadata records per eligible folder and accepts 10 through 100000. Requests page through at most 200 records at a time; historical bodies are not downloaded for inference. `mail.smartArchive.historyDays` defaults to 0 (all dates), or accepts 1 through 36500 days. A reached limit, unavailable folder or changed folder forces review and is not proof that no match exists. Review can skip an entire group or individual included messages; skipped messages remain unmoved.
