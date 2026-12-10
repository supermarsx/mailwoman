## Admin › Users list (t107): the table, its search, filters, saved views and bulk actions.

admin-userlist-caption = Users. Column headers sort the list.
admin-userlist-search = Search users
admin-userlist-search-placeholder = Name, address, alias or domain
admin-userlist-count = { $count ->
    [one] { $count } user
   *[other] { $count } users
}
admin-userlist-count-filtered = { $count ->
    [one] { $count } of { $total } users matches
   *[other] { $count } of { $total } users match
}
admin-userlist-range = { $from }–{ $to } of { $total }
admin-userlist-loading = Loading users…
admin-userlist-retry = Try again
admin-userlist-empty-filtered = No users match this search and these filters.
admin-userlist-compact = Compact rows
admin-userlist-columns = Columns
admin-userlist-columns-legend = Show columns
admin-userlist-actions = Actions
admin-userlist-paging = Pages of users
admin-userlist-page-size = Rows per page
admin-userlist-prev = Previous
admin-userlist-next = Next
admin-userlist-sort-by = Sort by
admin-userlist-sort-asc = { $column }, ascending
admin-userlist-sort-desc = { $column }, descending

## Columns
admin-userlist-col-user = User
admin-userlist-col-domain = Domain
admin-userlist-col-status = Status
admin-userlist-col-2fa = Two-factor
admin-userlist-col-role = Console role
admin-userlist-col-last-signin = Last sign-in
admin-userlist-col-last-seen = Last seen
admin-userlist-col-created = Created
admin-userlist-col-quota = Quota
admin-userlist-col-profile = Feature profile
admin-userlist-col-linked = Linked mailboxes

## Cell values
admin-userlist-state-active = Active
admin-userlist-state-pending = Never signed in
admin-userlist-state-blocked = Blocked
admin-userlist-state-disabled = Disabled
admin-userlist-state-deleted = Deleted
admin-userlist-2fa-passkey = Passkey
admin-userlist-2fa-totp = Authenticator app
admin-userlist-2fa-none = None
admin-userlist-signin-never = Never
admin-userlist-signin-at = { $relative } ({ $exact })
admin-userlist-seen-never = No activity recorded
admin-userlist-seen-at = Last seen { $relative } ({ $exact })
admin-userlist-quota-unlimited = Unlimited
admin-userlist-profile-default = Default
admin-userlist-profile-via-user = Assigned to this user
admin-userlist-profile-via-group = From a group
admin-userlist-profile-via-domain = From the domain
admin-userlist-more = More actions
admin-userlist-more-for = More actions for { $account }
admin-userlist-select = Select { $account }
admin-userlist-select-page = Select every user on this page

## Filters
admin-userlist-filters = Filters
admin-userlist-add-filter = Add filter
admin-userlist-clear-all = Clear all
admin-userlist-chip-edit = Edit filter { $label }
admin-userlist-chip-remove = Remove filter { $label }
admin-userlist-filter-domain = Domain
admin-userlist-filter-status = Status
admin-userlist-filter-tfa = Two-factor
admin-userlist-filter-role = Console role
admin-userlist-filter-profile = Feature profile
admin-userlist-filter-signin = Last sign-in
admin-userlist-filter-created = Created
admin-userlist-filter-no-choices = Nothing to choose from yet.
admin-userlist-filter-remove = Remove filter
admin-userlist-apply = Apply
admin-userlist-cancel = Cancel
admin-userlist-role-any = Any console role
admin-userlist-role-none = No console role
admin-userlist-profile-none = No profile (default)
admin-userlist-signin-older = { $days ->
    [one] More than { $days } day ago
   *[other] More than { $days } days ago
}
admin-userlist-signin-within = { $days ->
    [one] In the last { $days } day
   *[other] In the last { $days } days
}
admin-userlist-signin-custom = More than this many days ago:
admin-userlist-signin-days = Days
admin-userlist-days-invalid = Enter a whole number of days from 1 to 36500.
admin-userlist-created-from = From
admin-userlist-created-to = To
admin-userlist-created-between = { $from } to { $to }
admin-userlist-created-since = since { $date }
admin-userlist-created-until = until { $date }
admin-userlist-dates-invalid = The start date is after the end date.

## Saved views
admin-userlist-views = Saved views
admin-userlist-view-save = Save this view…
admin-userlist-view-name = Name of the view
admin-userlist-view-save-confirm = Save view
admin-userlist-view-delete = Delete view “{ $name }”

## Row and bulk actions
admin-userlist-bulk = Actions on the selected users
admin-userlist-selected = { $count ->
    [one] { $count } selected
   *[other] { $count } selected
}
admin-userlist-clear-selection = Clear selection
admin-userlist-block = Block login
admin-userlist-unblock = Unblock login
admin-userlist-sign-out = Sign out everywhere
admin-userlist-delete = Delete local access
admin-userlist-bulk-profile = Assign feature profile
admin-userlist-bulk-profile-clear = Remove the user’s own profile
admin-userlist-confirm-skipped = { $count ->
    [one] { $count } selected user is skipped: the action does not apply to it.
   *[other] { $count } selected users are skipped: the action does not apply to them.
}
admin-userlist-confirm-block = { $count ->
    [one] Block login for { $count } user?
   *[other] Block login for { $count } users?
}
admin-userlist-confirm-block-one = Block login for { $account }?
admin-userlist-confirm-block-body = New sign-ins are refused and current Mailwoman sessions end. The upstream mailbox is not changed.
admin-userlist-confirm-block-action = Block login
admin-userlist-confirm-unblock = { $count ->
    [one] Unblock login for { $count } user?
   *[other] Unblock login for { $count } users?
}
admin-userlist-confirm-unblock-one = Unblock login for { $account }?
admin-userlist-confirm-unblock-body = The local login block is removed. Other security restrictions still apply.
admin-userlist-confirm-unblock-action = Unblock login
admin-userlist-confirm-signout = { $count ->
    [one] Sign out { $count } user everywhere?
   *[other] Sign out { $count } users everywhere?
}
admin-userlist-confirm-signout-one = Sign out { $account } everywhere?
admin-userlist-confirm-signout-body = Every open Mailwoman session of these users ends. They can sign in again.
admin-userlist-confirm-signout-action = Sign out
admin-userlist-confirm-delete = { $count ->
    [one] Delete local access for { $count } user?
   *[other] Delete local access for { $count } users?
}
admin-userlist-confirm-delete-one = Delete local access for { $account }?
admin-userlist-confirm-delete-body = A deleted access record is kept so the user is not enrolled again automatically. Mailwoman settings, history and the upstream mailbox stay stored. Type the address to confirm.
admin-userlist-confirm-delete-action = Delete local access
admin-userlist-confirm-profile = { $count ->
    [one] Change the feature profile of { $count } user?
   *[other] Change the feature profile of { $count } users?
}
admin-userlist-confirm-profile-one = Change the feature profile of { $account }?
admin-userlist-confirm-profile-body = The profile is assigned to each user directly and applies from their next request. Native, proxy, and SSO mailbox identities are supported.
admin-users-profile-help = Select Default to remove this user's direct assignment and use the profiles inherited from their groups or domain.
admin-users-profile-ambiguous = This user has multiple sign-in identities. Choose the intended identity in Feature profiles.
admin-users-profile-unavailable = No verified mailbox identity is available. This user must sign in before a profile can be assigned.
admin-userlist-confirm-profile-action = Change profile
admin-userlist-bulk-done-block = { $count ->
    [one] Blocked login for { $count } user.
   *[other] Blocked login for { $count } users.
}
admin-userlist-bulk-done-unblock = { $count ->
    [one] Unblocked login for { $count } user.
   *[other] Unblocked login for { $count } users.
}
admin-userlist-bulk-done-signout = { $count ->
    [one] Signed out { $count } user.
   *[other] Signed out { $count } users.
}
admin-userlist-bulk-done-delete = { $count ->
    [one] Deleted local access for { $count } user.
   *[other] Deleted local access for { $count } users.
}
admin-userlist-bulk-done-profile = { $count ->
    [one] Changed the feature profile of { $count } user.
   *[other] Changed the feature profile of { $count } users.
}
admin-userlist-bulk-failed = { $done } done, { $failed } failed: { $reason }

## Account detail tabs (#/users/<id>/<tab>)
admin-user-tabs-label = Account sections
admin-user-tab-overview = Overview
admin-user-tab-profile = Feature profile
admin-user-tab-senders = Sender restrictions
admin-user-tab-security = Security
admin-user-tab-sessions = Sessions
admin-user-tab-compliance = Compliance
admin-user-tab-access = Access and removal

admin-senders-help = Optionally restrict which From addresses this mailbox may use. The mail provider still decides which addresses the mailbox can send as.
admin-senders-effective = Active policy
admin-senders-source-default = Built-in default
admin-senders-source-global = Server policy
admin-senders-source-domain = Domain policy
admin-senders-source-admin-user = Mailbox override
admin-senders-source-managed = Managed policy
admin-senders-effective-upstream = The upstream Send As policy applies.
admin-senders-locked = A higher-level policy is locked for this mailbox. It applies before mailbox overrides.
admin-senders-native-required = This mailbox uses a proxy account. Configure sender restrictions for its domain or for the server in Settings.
admin-senders-mode = Mailbox policy
admin-senders-mode-inherit = Inherit server or domain policy
admin-senders-mode-upstream = Follow upstream Send As only
admin-senders-mode-restrict = Limit to matching rules
admin-senders-addresses = Exact email addresses
admin-senders-address-help = One complete address per line, for example billing@example.org.
admin-senders-domains = Exact domains
admin-senders-domain-help = One ASCII or punycode domain per line, for example example.org. Subdomains need separate rules.
admin-senders-patterns = Regular expressions
admin-senders-pattern-help = One case-insensitive expression per line. It must match the full From address, for example billing[0-9]+@example[.]org.
admin-senders-builder = Rule presets and builder
admin-senders-preset-mailbox = Add this mailbox address
admin-senders-preset-domain = Add this mailbox domain
admin-senders-preset-plus = Add this mailbox’s plus tags
admin-senders-builder-template = Rule type
admin-senders-builder-address = Exact address or shared alias
admin-senders-builder-domain = Exact domain
admin-senders-builder-plus = Plus tags for an address
admin-senders-builder-value = Email address
admin-senders-builder-add = Add rule
admin-senders-builder-domain-invalid = Enter a domain such as example.org.
admin-senders-test = Test a From address
admin-senders-test-address = Sample From address
admin-senders-test-help = The server checks your unsaved rules. A match meets any one rule. The mail provider still checks Send As permission when mail is sent.
admin-senders-testing = Checking the address…
admin-senders-test-pass = Matches the proposed restrictions.
admin-senders-test-fail = Does not match the proposed restrictions.
admin-senders-candidate-invalid = Enter a complete email address.
admin-senders-empty = Add at least one address, domain, or expression, or select Follow upstream Send As only.
admin-senders-too-many = Each list can contain up to 64 rules.
admin-senders-review = Review and save
admin-senders-reset = Reset changes
admin-senders-confirm = Save sender policy for { $account }?
admin-senders-confirm-help = The mailbox will use this policy for future sends.
admin-senders-saved = Sender policy saved.
admin-user-overview-status = Status
admin-user-overview-last-signin = Last sign-in
admin-user-never = Never
admin-user-status-active = Active
admin-user-status-disabled = Blocked
admin-user-status-deleting = Deleting
admin-user-status-deleted = Deleted
admin-user-compliance-title = Data requests for this account
admin-user-compliance-help = Requests filed for this account's addresses. Open one in Data requests to act on it.
admin-user-compliance-empty = No data requests for this account.
admin-user-compliance-due = due { $date }
admin-user-compliance-open-all = Open all data requests
