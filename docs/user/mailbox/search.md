---
title: Searching
screen: true
---
# Searching

The search box above the message list finds messages by sender, recipient, subject, text, attachment, date, size and more. You can type a query with operators, or build it with the **Filters** panel, which writes the query for you.

![The mailbox after a search for from:priya subject:spring: the query in the search box, the row of filter chips under it, and the single matching message in the list.](/screenshots/user-mailbox/search-results.webp){.mw-shot}

1. The search box. The query here is `from:priya subject:spring`.
2. The matching message. The row shows the folder the message is in.
{.mw-callouts}

Under the search box a row of chips shows how Mailwoman read the query: **Folder: Inbox**, **From: priya** and **Subject: spring**. A chip has an **×** to remove it. The row scrolls sideways when it is longer than the list.

## Search for messages

1. Click the search box (**Search mail**).
2. Type a query, for example `from:alice subject:invoice larger:1m`, and press Enter, or click **Search**.
3. Open a result by clicking its row.
4. To clear the search, click the **×** in the search box, or press Esc.

By default a search covers the folder you are in. To search every folder, choose **All folders** for the **Folder** filter ([Search in other folders](#search-in-other-folders)).

## Words and operators

Words you type are matched against the message text. Put a phrase in quotes to match it exactly. Add an operator and a colon to limit a word to one field:

| Operator | Finds |
|---|---|
| `from:` | messages from a sender (name or address) |
| `from-domain:` | messages from a domain |
| `to:`, `cc:`, `bcc:` | messages addressed or copied to someone. Bcc requires a retained Bcc header |
| `from:me`, `to:me` | messages matching your current mailbox address or a saved sending identity |
| `subject:` | words in the subject |
| `body:` | words in the message text |
| `text:` | words in all the message text |
| `filename:` | an attachment file name |
| `tag:`, `label:` | a label |
| `list:` | a mailing list by its List-ID |
| `deliveredto:`, `rfc822msgid:`, `header:` | delivery address, exact Message-ID, or a retained header. Use `header:List-Id` for header presence and `header:X-Custom:"meeting notes"` for its value |
| `mentions:` | messages that mention someone |
| `in:` | a folder, a role such as `in:archive`, or `in:snoozed`. Use `in:anywhere` to include all folders allowed by your policy, including Trash |
| `has:attachment`, `has:images`, `has:calendar` | attachments, inline images or calendar events |
| `has:userlabels`, `has:nouserlabels` | messages with or without user labels |
| `has:youtube`, `has:drive`, `has:document`, `has:spreadsheet`, `has:presentation` | recognized YouTube, Drive, Docs, Sheets or Slides links in the message |
| `is:` | state such as `read`, `unread`, `starred`, `muted`, `important`, `answered`, `forwarded`, `followup`, `finished` or `high-priority` |
| `after:`, `before:`, `newer:`, `older:` | an absolute date. Use `YYYY-MM-DD`, `YYYY/MM/DD` or `MM/DD/YYYY` |
| `newer_than:`, `older_than:` | a relative date such as `7d`, `2m` or `1y` |
| `size:`, `larger:`, `smaller:` | thresholds in bytes, optionally suffixed with `k`, `m` or `g` |
| `pinned:` or `is:pinned` | pinned messages |
| `include:trash` | also search the Trash folder |

Use a space or `AND` to require both terms. Use `OR`, `|`, `||` or braces to accept alternatives, as in `{invoice receipt}`. A leading `-` or `NOT` excludes a term. Parentheses group expressions, and a field can apply to a whole group, as in `subject:(invoice overdue)`. Prefix a word with `+` for an exact match. Use `invoice AROUND 5 payment` for nearby words, or quote the whole proximity expression to require that order. A group or an OR appears as one **Expression** chip. Quote a literal pipe, as in `subject:"Review | Q4"`.

These operators use the information available to Mailwoman in engine mode. `label:encryptedmail` finds locally recognized S/MIME or OpenPGP encryption. Gmail inbox categories and custom star colors require Gmail's private metadata. Engine search reports these as unavailable. In JMAP proxy mode, Mailwoman sends the query text to the upstream mail server. Which operators work depends on that server. Offline search is limited to cached data. [Gmail's published operator reference](https://support.google.com/mail/answer/7190)

## Build a query with Filters

Click **Filters** (the funnel button) to open the **Guided search** panel.

![The Filters panel under the search box: the buttons From, To, Subject, Body, Date and Folder, the checkboxes Has attachment, Unread, Flagged, Marked for follow-up, Finished, Mentions me and Include Trash, and the Add filter button.](/screenshots/user-mailbox/search-filters.webp){.mw-crop}

1. The buttons **From**, **To**, **Subject**, **Body**, **Date** and **Folder**. Each opens a small editor for one filter.
2. The checkboxes **Has attachment**, **Unread**, **Flagged**, **Marked for follow-up**, **Finished** and **Mentions me**.
3. **Include Trash**. It applies when you search all folders; a selected folder is searched directly.
4. **Add filter** opens a menu with more filters, such as **Has event**.
{.mw-callouts}

Every change in the panel writes the query into the search box, and every change you type in the search box updates the chips.

### Choose a sender, a date or a folder

![The Filters panel after choosing From: a field for the sender, and the buttons Exclude matches, Apply and Cancel.](/screenshots/user-mailbox/search-from-filter.webp){.mw-crop}

**From**, **To**, **Subject** and **Body** each ask for a value. Tick **Exclude matches** to find messages that do **not** match, then choose **Apply**.

![The Filters panel after choosing Date, with fields for After and Before.](/screenshots/user-mailbox/search-date-filter.webp){.mw-crop}

**Date** asks for **After** and **Before**. Leave one empty for an open end. Dates are written as `YYYY-MM-DD`; a date that does not fit shows **Enter dates as YYYY-MM-DD.**

### Search in other folders

![The Filters panel after choosing Folder, with the choices All folders and Current folder (Inbox).](/screenshots/user-mailbox/search-scope.webp){.mw-crop}

**Folder** opens a list. Choose **All folders**, a single folder, or the current folder, and then **Apply**. **Remove** drops the folder filter.

## Wildcards and email addresses

Use `*` to match any sequence of characters in an unquoted term: `subject:proj*` finds words starting with “proj”. `»` is ordinary text, not a wildcard.

An address pattern containing `@` searches complete parsed email addresses, including punctuation. `from:*@*example*` searches senders, `to:*@example.org` searches recipients and `cc:*@example.org` searches copied recipients. An unqualified pattern such as `*@*name*` searches all three address lists. Display names do not count as email addresses. Matching ignores letter case.

Quoted values keep their existing literal phrase behavior; wildcard markers inside quotes do not expand. Patterns are not regular expressions.

Address-pattern updates preserve the existing search index and refresh address coverage automatically. When search data needs repair, Mailwoman uses available stored content and can recover evicted message bodies from the connected mail source. Incomplete indexing produces a retryable indexing notice instead of an empty result; retry after the source has connected and repair has finished.

## Search from a message

In the reader, **Search related messages** offers searches by sender, subject, sender domain or folder. When a conversation is available, choose **View conversation** to see its messages. Both actions are also available from message context menus. [Reading messages](/user/mailbox/reading)

## Saved searches

A saved search can show up as a folder in your folder list. You create them in Settings, in **Saved searches**, as a search folder with its conditions. A search folder shows matching messages without moving or copying them. See [Mail settings](/user/settings/mail).

## Options

| Label | What it does | Default |
|---|---|---|
| Default search scope ([`mail.search.defaultScope`](/admin/settings#mail.search.defaultScope)) | Where new searches start: **Current folder** or **All folders** | **Current folder** |

The setting is in **Saved searches** in Settings. Saved searches keep their own scope.

## Troubleshooting

- **A search finds nothing in Trash.** When searching all folders, add `include:trash` or `in:anywhere`, or tick **Include Trash**.
- **"Enter a size such as 500k, 2m or 1g."**: a `larger:` or `smaller:` value was not in that form.
- **Old messages are missing**: the search covers the current folder only. Choose **All folders**.

## Related

- [Reading messages](/user/mailbox/reading)
- [Folders and labels](/user/mailbox/folders-labels)
- [Attachments](/user/mailbox/attachments)
- [Mail settings](/user/settings/mail)
