---
title: AI assistant
screen: true
---

# AI assistant

The AI assistant is an optional set of writing and mail helpers that send text to an AI
service your administrator chose. It is off unless your administrator turns it on, and
what it may do and see is set by them. This page explains what you will see and what
leaves your device. The administrator side is described in [AI assistant: data flows and controls](/assist).

The pictures below use the Mailwoman interface with a simulated assistant response and fictional mail.

![The AI assistant workspace with a question about a catalogue proof, a simulated reply and a proposed mail search.](/screenshots/user-assistant/workspace.webp){.mw-shot}

## Before you start

Nothing appears until your administrator has set up an AI service and granted the
assistant its capabilities. If the gateway is off, your own settings cannot override that deployment decision, and no message content leaves your device. Your personal **Enable AI assistant** switch can turn off an available assistant. Your administrator can also remove
the assistant for your account, or require your consent first.

## What can leave your device

When the assistant is on, a **What can leave this device** note is shown with the
assistant. It says, in the words of the application:

- the selected message text (subject and body) for the tool you chose;
- the name of the AI service's host it was sent to;
- never: end-to-end-encrypted content, attachments, your credentials or other accounts,
  unless your administrator has allowed encrypted content and attachments to be sent.

The note also says "Send is never automated — you always confirm before anything leaves
your Outbox."

::: warning Automatic label suggestions
If your administrator has granted automatic labels, the note adds: "Auto-tag is on: each
time you open a message, its subject and preview are sent to" the AI service "to suggest
labels, without you selecting anything." If that is not acceptable, ask your
administrator to turn the capability off.
:::

## Ask the assistant

When the **assistant** capability is available, open **AI assistant** in the mailbox sidebar. Expand **Message context** to select subjects, sender addresses and previews from the current message list or search results. The selected count is visible before asking. Bodies and attachments are excluded from this workspace. You can turn off context for one question, stop a streaming response, or clear the conversation.

The assistant can propose a search, opening a message, listing folders, creating a draft, archiving mail, inspecting or changing supported preferences, inspecting or rebuilding your search index, or running an enabled prompt trigger. A proposal does nothing until you choose **Review**, check the tool and exact parameters, and choose **Confirm action**. Draft creation opens the normal composer with the proposed text; sending still requires the normal composer and Outbox controls. Unsupported tools and attempts to change the assistant’s own permissions are refused.

![The action review dialog showing the proposed subject search and the Confirm action button.](/screenshots/user-assistant/review.webp){.mw-crop}

Search opens results in your mailbox. Select results in **Message context** before sending them to the provider, or choose **Continue with these results** to explicitly share the bounded tool results for a follow-up answer. This does not automatically apply another action. Opening a message uses a normal reader tab. Archive actions use the existing mailbox Undo flow. Index rebuilding processes only your authenticated mailbox, is available in engine mode, and never sends the index to an AI provider.

### Personal settings and prompt rules

Open **Settings → AI assistant** to set general instructions, context and conversation limits, sharing preferences, and separate permissions for search, archive, preferences, index maintenance and triggers. Archive, preference changes, indexing and triggers default to disabled. Administrator defaults and locks apply to every setting. Provider selection and data-sharing ceilings remain administrator controlled.

**Archiving instructions** explain how you organize mail. Add exact sender or domain **Archiving prompt rules** for exceptions; matching enabled rules apply in list order after the general instructions. Each rule starts disabled and is saved explicitly. To use them, choose Smart Archive’s **Suggest using AI and message context…** strategy with assistant archiving and selected-message sharing allowed. It uses bounded previews and related folder history, excludes default folders, rejects invented destinations, and always presents the destination picker before moving anything. This strategy sends context to your configured provider; the other matching strategies remain local metadata matching.

**Prompt triggers** run manually or when new mail arrives while the assistant workspace is open. Triggers start disabled, have a minimum interval, and produce proposals only. When multiple incoming-mail triggers are eligible, the first available rule runs. Arrivals while a response is in progress are skipped. These are workspace automations, not server-side scheduled jobs; closing the workspace stops them. They never apply archive or settings actions automatically.

Prior turns are shared only within the same account, folder and content class. **Clear conversation** removes them from the next request; it does not retract content already sent to the provider. Saved chats and their retention are controlled by the workspace history settings below.

## Writing help in the message editor

In the message editor, a **Writing assistant** group appears when your administrator has
granted writing tools. Its menu offers:

- **Fix grammar** corrects spelling and grammar.
- **Rewrite** makes the message clearer.
- **Adjust tone** rewrites it in a **Tone**: **Neutral**, **Friendly**, **Formal**,
  **Concise** or **Assertive**.
- **Translate** translates it into the **Language** you pick.

Write something first; with an empty message the tool says "Write something first." The
whole text of your draft is sent to the AI service. The result appears as a **Suggested
edit**. Choose **Apply to draft** to replace your text, or **Discard** to keep yours.

The tools work on ordinary drafts. If a draft quotes a decrypted message, such as a reply
or forward of one, or is set to be encrypted, the tools do not run on it unless your
administrator allows decrypted content to be sent, and they say "Not sent to the AI assistant: this draft may contain
text from an encrypted message, and decrypted content is not allowed to be sent."

If dictation is granted, **Hold to dictate** records while you hold the button. It uses
your browser's on-device speech recognition when there is one; otherwise "Audio is
transcribed by your AI assistant endpoint."

## Translate an opened message

When your assistant policy permits access to message bodies, choose **Translate message with AI** in the message actions. Select a language and start the translation. Mailwoman shares the subject and message text with the configured provider and shows the translation alongside the original.

To translate opened messages into the interface language, opt in to **Automatically translate opened messages** under **Settings → AI assistant → General**. The same content-sharing policy applies.

## Suggested labels

When automatic labels are granted, **Suggested labels** appear for an opened message,
each with a confidence percentage and an **Apply** button. After applying one, **Undo**
removes it. Tick **Apply automatically** to have suggested labels applied for you.

## Troubleshooting

- **The assistant is missing.** Your administrator has not turned it on for your account.
- **"The AI assistant could not complete that just now."** The AI service did not answer,
  or a limit was reached. Try again later.

## Related

- [AI assistant: data flows and controls](/assist)
- [Encryption keys](/user/encryption-keys)
- [Composing messages](/user/mailbox/composing)


## Chat workspace and usage

Open the AI assistant workspace for multiple named chat tabs, streamed replies and optional dictation. You can float the chat into a separate window and reattach it. Chat history is encrypted with the account's offline vault and stays scoped to that account; if the vault is unavailable, history is not saved in plaintext. Settings let you disable history, set retention and tab limits, turn streaming/dictation/floating chat on or off, and configure the permissions your administrator permits.

The assistant can propose reading permitted message bodies, searching related mail, drafts, Outbox checks, archive/Smart Archive, moves, organization, selection, deletion, folder emptying and unsubscribe actions. Available actions depend on your grants and mailbox permissions. Unsubscribe destinations come from the message's authenticated headers and are shown for review. Permanent folder emptying retains its explicit count confirmation. Agent mode defaults on and can continue through a bounded number of steps. Skipping mailbox confirmations requires an administrator grant and never grants additional mailbox access.

In **Settings → AI assistant → Usage**, view request/token budgets, reset times, seven-day trends, completion and failure counts, cancellations, quota blocks and latency. Some token totals are estimates; these are labelled separately. Statistics never include your prompts, messages or responses. Refresh to retrieve current counters. Your administrator can set limits for your account and the shared provider profile.

## Modes, personalities and goals

Choose Chat, Triage, Drafting, Research or Organizing in the assistant settings, or create a named configuration. Each configuration combines chat/agent mode, a personality, your instructions and a requested set of tools. You can require extra confirmation for individual tools. These choices can narrow your existing permissions; they cannot grant access or change the provider profile assigned by your administrator. Administrator defaults and locks apply to these settings too.

Agent mode includes a goal panel and local todo tools by default. Give it an objective to track a task list, task dependencies and progress across tool results. Turn, action and retry limits bound each run. Pause stops continuation, Cancel ends the goal, and Resume continues paused work within its remaining limits. Mail actions still follow the applicable permission and confirmation policy.

Goals and tasks are saved in encrypted, account-scoped browser storage when persistence is enabled. After a reload, unfinished work is paused until you choose Resume. You can disable goal persistence, change retention or disable agent goals and task tools in your settings, subject to administrator locks. Activity summaries show plans, task status and tool activity; they do not expose private reasoning or imply an action succeeded without a tool result.
