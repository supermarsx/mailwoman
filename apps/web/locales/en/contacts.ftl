# Mailwoman — contacts module strings (source locale: en).
# Lazily loaded by the contacts area (loadCatalog('contacts')). Untrusted contact
# names / emails are <bdi>-wrapped for display; raw name interpolation into
# accessible names is intentional (isolation marks would break exact SR labels).

contacts-title = Contacts
contacts-search = Search contacts
contacts-new = New contact
contacts-find-duplicates = Find duplicates
contacts-loading = Loading…
contacts-address-card = Contact details
contacts-address-recipients = Show recipients
contacts-address-save = Save contact
contacts-address-compose = Send email
contacts-visit-domain = Visit { $domain } in a new tab
contacts-address-unsaved = This address is not saved in your contacts.
contacts-address-book = Address book
contacts-address-lookup-failed = Contact information could not be loaded. Try again.
contacts-address-save-failed = The contact could not be saved. Try again.
contacts-address-saved = Contact saved.
contacts-address-loading = Loading contact…
contacts-none = No contacts.
contacts-list = Contact list
contacts-favorite = Favorite { $name }
contacts-export-vcard = Export vCard
contacts-export-csv = Export CSV
contacts-select-hint = Select a contact to see their card.

# -- Sidebar -----------------------------------------------------------------
contacts-books-groups = Address books and groups
contacts-address-books = Address books
contacts-all = All contacts
contacts-favorites = Favorites
contacts-groups = Groups
contacts-new-group = New group
contacts-new-group-name = New group name
contacts-group-name-placeholder = Group name
contacts-create = Create
contacts-data = Data
contacts-import = Import…

# -- Business card -----------------------------------------------------------
contacts-card = Contact { $name }
contacts-favorited = Favorited
contacts-favorite-action = Favorite
contacts-email = Email
contacts-phone = Phone
contacts-dates = Dates
contacts-groups-label = Groups
contacts-notes = Notes
contacts-security-key = Security key
contacts-key-on-file = A key or certificate is on file. It is shown for information only.
contacts-no-key = No key on file.
contacts-directory-security = Directory security
contacts-member-of = Member of
contacts-group-membership = { $name } membership

# -- Editor ------------------------------------------------------------------
contacts-new-contact = New contact
contacts-edit-contact = Edit contact
contacts-full-name = Full name
contacts-given = Given name
contacts-given-placeholder = Given
contacts-surname = Surname
contacts-surname-placeholder = Surname
contacts-organization = Organization
contacts-job-title = Job title
contacts-job-title-placeholder = Title
contacts-email-n = Email { $n }
contacts-email-label = Email { $n } label
contacts-email-label-placeholder = work
contacts-remove-email = Remove email { $n }
contacts-add-email = Add email
contacts-phone-n = Phone { $n }
contacts-remove-phone = Remove phone { $n }
contacts-add-phone = Add phone
contacts-security-key-label = Security key (opaque placeholder)
contacts-security-key-placeholder = PGP key / S-MIME cert (display-only)
contacts-favorite-word = Favorite

# -- Import dialog -----------------------------------------------------------
contacts-import-title = Import contacts
contacts-imported = Imported { $count ->
    [one] { $count } contact
   *[other] { $count } contacts
}.
contacts-import-hint = Paste vCard (.vcf) or CSV, or choose a file. The format is detected automatically.
contacts-import-file = Import file
contacts-paste = Paste vCard or CSV
contacts-preview = Preview
contacts-map-columns = Map columns
contacts-col = Column
contacts-maps-to = Maps to
contacts-sample = Sample
contacts-map-column = Map column { $header }
contacts-preview-count = Preview ({ $count })
contacts-import-preview = Import preview
contacts-no-name = (no name)
contacts-no-email = no email
contacts-import-n = Import { $count ->
    [one] { $count } contact
   *[other] { $count } contacts
}

# -- Merge dialog ------------------------------------------------------------
contacts-merge-title = Merge duplicates
contacts-merge-review-hint = Review the merged card. The other cards become tombstones (reversible).
contacts-merged-preview = Merged preview
contacts-emails = Emails
contacts-phones = Phones
contacts-merge-confirm = Merge contacts
contacts-no-duplicates = No duplicates found.
contacts-possible-duplicates = { $count } possible duplicates
contacts-review-merge = Review merge

contacts-editor-person = Name and work
contacts-editor-reach = Email and phone
contacts-editor-other = Notes and preferences
contacts-editor-save-error = The contact could not be saved. Your changes are still here. Try again.

contacts-group-editor-help = Create a group in an address book, then add members from their contact cards.
contacts-group-details = Group details
contacts-group-save-error = The group could not be saved. Your changes are still here. Try again.

contacts-edit-group = Edit contact group
contacts-edit-named-group = Edit group { $name }
contacts-group-name = Group name
contacts-group-edit-help = Update this group's name. Its address book and membership remain unchanged.

# -- Management pages (t39 R6) -------------------------------------------------
contacts-back-to-list = Back to contacts
contacts-membership-title = Group membership
contacts-membership-help = Pick a group, then add or remove its members. Changes are saved as you make them.
contacts-membership-no-groups = No groups yet. Create one to start adding members.
contacts-membership-pick = Select a group to see its members.
contacts-membership-of = Members of { $name }
contacts-membership-members = Members
contacts-membership-add = Type a name or address to add a member
contacts-membership-add-group = Type a group name to add this contact
contacts-membership-count = { $count ->
    [one] 1 member
   *[other] { $count } members
}
contacts-membership-failed = Some membership changes could not be saved. The list shows what is stored.
contacts-membership-manage = Manage group membership
contacts-import-source = Source
contacts-import-book = Address book
contacts-import-review = Review
contacts-import-empty = Choose a file or paste vCard or CSV text, then select Preview. The contacts found are listed here, and you can leave any of them out.
contacts-merge-sets = Possible duplicates
contacts-merge-set = Duplicates of { $name }
contacts-merge-keep = Card to keep
contacts-merge-done = Merged into { $name }.
contacts-address-actions = Contact actions
contacts-address-save-to = Save to contacts
contacts-address-goto = Go to contact
contacts-address-copy = Copy contact information
contacts-address-copied = Contact information copied.
contacts-address-copy-failed = Could not copy the contact information.

# -- Share and favorites (card, list, bulk) -----------------------------------
contacts-share = Share contact
contacts-share-email = Send contact by email
contacts-share-copy = Copy as vCard
contacts-share-download = Download .vcf
contacts-share-native = Share…
contacts-share-copied = vCard copied.
contacts-share-copy-failed = Could not copy the vCard.
contacts-share-downloaded = vCard downloaded.
contacts-share-failed = The contact could not be shared.
contacts-share-attach-failed = The .vcf file could not be attached, so the vCard is in the message text.
contacts-address-saved-favorite = Contact saved and added to favorites.
contacts-favorite-add = Add to favorites
contacts-favorite-remove = Remove from favorites
contacts-favorite-save = Save and add to favorites
contacts-favorite-added = { $name } added to favorites.
contacts-favorite-removed = { $name } removed from favorites.
contacts-favorite-failed = Favorites could not be updated.
contacts-select-row = Select { $name }
contacts-selected-count = { $count } selected
contacts-select-clear = Clear selection
contacts-bulk-actions = Actions for the selected contacts
contacts-bulk-favorites-added = { $count } added to favorites.
contacts-bulk-favorites-removed = { $count } removed from favorites.
contacts-row-menu = Actions for { $name }
contacts-favorites-empty = No favorites yet. Use the star on a contact to add one.

# -- Save contacts from a message --------------------------------------------
contacts-save-sender = Save sender as contact
contacts-save-open-contact = Open contact
contacts-save-contacts = Save contacts from this message
contacts-save-new = Save new contacts
contacts-save-recipients = Save all recipients
contacts-save-choose = Choose contacts…
contacts-save-own = This is one of your own addresses.
contacts-save-automated = This looks like an automated sender (no-reply, notifications).
contacts-save-no-sender = This message has no sender address.
contacts-save-no-book = No address book can take new contacts.
contacts-save-saved-one = Saved { $name } to { $book }
contacts-save-saved-many = Saved { $count } contacts to { $book }
contacts-save-undo = Undo
contacts-save-open = Open
contacts-save-already = { $name } is already in your contacts.
contacts-save-already-many = All { $count } contacts are already saved.
contacts-save-failed = The contact could not be saved. Try again.
contacts-save-partial = Saved { $saved } of { $total } contacts. The others could not be saved.
contacts-save-removed = Saved contacts removed.
contacts-save-nothing = Nobody to save: everyone is already in your contacts, is you, or looks automated.
contacts-save-note = Saved from a message on { $date }
contacts-save-dialog-title = Save contacts from this message
contacts-save-loading = Loading addresses…
contacts-save-pick = Save { $email }
contacts-save-name = Name
contacts-save-email = Email
contacts-save-book = Address book
contacts-save-group = Group
contacts-save-group-none = No group
contacts-save-book-readonly = { $name } (read-only)
contacts-save-show-automated = Show automated and no-reply addresses
contacts-save-saved-heading = Already in your contacts
contacts-save-open-link = Open contact
contacts-save-already-badge = Already saved
contacts-save-submit =
    { $count ->
        [one] Save 1 contact
       *[other] Save { $count } contacts
    }
contacts-save-cancel = Cancel
contacts-save-role-from = From
contacts-save-role-replyTo = Reply-To
contacts-save-role-to = To
contacts-save-role-cc = Cc
contacts-save-role-bcc = Bcc
contacts-save-role-sender = Sender
contacts-save-settings-title = Save contacts from messages
contacts-save-settings-enabled = Offer Save contacts from this message
contacts-save-settings-enabled-help = Adds the item to message menus and the reader More menu.
contacts-save-settings-sender = Offer Save sender as contact
contacts-save-settings-sender-help = A one-click item in message menus.
contacts-save-settings-scope = Ticked first in the dialog
contacts-save-settings-scope-sender = Sender only
contacts-save-settings-scope-sender-replyto = Sender and Reply-To
contacts-save-settings-scope-all = Everyone on the message
contacts-save-settings-skip = Skip automated senders
contacts-save-settings-skip-help = Leaves out no-reply, notification and bounce addresses unless you tick them.
contacts-save-settings-note = Add a note with the date
contacts-save-settings-note-help = The note reads "Saved from a message on" followed by the date.
contacts-save-settings-reply-to = Use Reply-To for list and notification senders
contacts-save-settings-reply-to-help = Saves the Reply-To address instead of From for those senders.
contacts-save-settings-book = Address book
contacts-save-settings-book-default = Default address book
