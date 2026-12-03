# Mailwoman — AI assistant strings (source locale: en). Ids prefixed `assist-`.
# The user-visible name is "AI assistant"; the ids, routes and module keep `assist`.
#
# HONESTY: the "what left the device" disclosure (assist-left-*, assist-disclosure-*)
# is a concrete, factual statement of exactly what the AI assistant can and cannot send, and
# that send is never automated. It is byte-compatible with the canonical wording in
# `src/modules/assist/types.ts` / `Disclosure.tsx`. Do NOT weaken it when translating:
# keep "never sends …", "excluded by default", and "Send is never automated" accurate.

# -- AI assistant chat panel ------------------------------------------------------
assist-panel-label = AI assistant
assist-heading = AI assistant
assist-transcript-label = AI assistant conversation
assist-proposed-action = Proposed action
assist-outbox-note = This would place a message in your Outbox. Nothing is sent until you confirm it there.
assist-review-outbox = Review in Outbox
assist-review = Review
assist-empty = Ask the AI assistant to summarise, draft, or find things. It can propose actions, but you always confirm them yourself.
assist-error = The AI assistant could not respond just now.
assist-input-label = Message the AI assistant
assist-input-placeholder = Ask the AI assistant…
assist-thinking = Thinking…
assist-ask = Ask

# -- Composer tools ---------------------------------------------------------
assist-composer-label = Writing help
assist-proofread-subject = Proofread subject
assist-apply-subject = Apply to subject
assist-composer-toolbar = Composer tools
assist-tool-grammar = Fix grammar
assist-tool-rewrite = Rewrite
assist-tool-tone = Adjust tone
assist-tool-translate = Translate
assist-toolarg-tone = Tone
assist-toolarg-translate = Language
assist-tone-neutral = Neutral
assist-tone-friendly = Friendly
assist-tone-formal = Formal
assist-tone-concise = Concise
assist-tone-assertive = Assertive
assist-busy = { $label }…
assist-composer-empty-error = Write something first.
assist-composer-error = The AI assistant could not complete that just now.
assist-composer-decrypted-withheld = Not sent to the AI assistant: this draft may contain text from an encrypted message, and decrypted content is not allowed to be sent.
assist-suggested-edit = Suggested edit
assist-apply-draft = Apply to draft
assist-discard = Discard

# -- Auto-tag ---------------------------------------------------------------
assist-autotag-label = Suggested labels
assist-apply-auto = Apply automatically
assist-apply-label = Apply { $label }
assist-remove-label = Remove { $label }
assist-apply = Apply
assist-undo = Undo

# -- Dictation --------------------------------------------------------------
assist-dictate-hold = Hold to dictate
assist-dictate-stop = Stop dictation
assist-dictate-hold-text = Hold to dictate
assist-dictate-listening = ● Listening…
assist-dictate-endpoint-note = Audio is transcribed by your AI assistant endpoint.
assist-dictate-err = Dictation error.
assist-transcribe-err = Could not transcribe audio.
assist-mic-err = Microphone unavailable.

# -- Semantic search --------------------------------------------------------
assist-semantic-label = Semantic search
assist-semantic-note = Query text is sent to your AI assistant endpoint to rank by meaning.

# -- "What left the device" disclosure --------------------------------------
assist-disclosure-summary = What can leave this device
assist-left-1 = the selected message text (subject + body) for the chosen capability
assist-left-2 = the endpoint host it was sent to
assist-left-3 = never: end-to-end-encrypted content (excluded by default)
assist-left-4 = never: attachments (excluded by default)
assist-left-5 = never: your credentials or other accounts
assist-disclosure-off = The AI assistant is off. No message content leaves this device.
assist-disclosure-sentence = When you use an AI assistant tool, the selected message text is proxied to { $host }. { $excl } Send is never automated — you always confirm before anything leaves your Outbox.
assist-disclosure-excl-one = It never sends { $a }.
assist-disclosure-excl-two = It never sends { $a } or { $b }.
assist-disclosure-admin-allowed = Your admin has allowed encrypted content and attachments to be sent.
assist-disclosure-autotag = Auto-tag is on: each time you open a message, its subject and preview are sent to { $host } to suggest labels, without you selecting anything.
assist-excluded-e2ee = end-to-end-encrypted content
assist-excluded-attachments = attachments

# -- Admin → AI assistant (deployment configuration) ------------------------------
# Wording here states what the server does. "Stop" takes effect on the running
# server; every other change is read when the server starts.
# Rebuilt on the settings form (f33, t32-cfg §4.12).
## Admin → AI assistant → provider profiles (t39 N8)
assist-settings-title = AI assistant
assist-settings-help = Choose what the assistant may access and propose. All actions require review. Administrator defaults and locks apply. Provider profiles and data-sharing ceilings are managed by your administrator.
assist-setting-instructions = Assistant instructions
assist-setting-instructions-help = Your preferences for tone, workflow and answers. Up to 8,000 characters. These instructions are sent to your configured provider.
assist-setting-includeMessageContext = Share selected message previews
assist-setting-includeMessageContext-help = Allow subjects, senders and previews you select to reach the configured provider. Bodies and attachments are excluded from this interface.
assist-setting-contextLimit = Message previews per request
assist-setting-contextLimit-help = Limit the number of message previews sent per request, from 1 to 50.
assist-setting-historyLimit = Previous exchanges per reply
assist-setting-historyLimit-help = Include up to 30 previous turns within the same account and folder boundary. Zero disables history. Clear chat removes this session’s history.
assist-setting-allowSearch = Find and open messages
assist-setting-allowSearch-help = Offer message search, opening messages and listing folders. Search results stay in your mailbox until you explicitly select them as context.
assist-setting-allowArchive = Suggest where to archive messages
assist-setting-allowArchive-help = Permit reviewed archive actions and the AI context strategy in Smart Archive. Disabled by default. AI destinations always require confirmation.
assist-setting-allowSettings = Suggest changes to my settings
assist-setting-allowSettings-help = Permit reviewed changes to a limited set of reading, appearance and Smart Archive preferences. The assistant cannot grant itself permissions or change security controls.
assist-setting-allowIndexing = Repair mailbox search
assist-setting-allowIndexing-help = Permit a confirmed rebuild of this mailbox’s local search index in engine mode. This can take time; it does not upload mail to an AI provider or rebuild other users’ indexes.
assist-setting-allowTriggers = Run automation rules
assist-setting-allowTriggers-help = Run enabled prompt rules manually or on incoming mail while the assistant workspace is open. Results are proposals; triggers never apply actions automatically. Disabled by default.
assist-setting-archiveInstructions = Archiving instructions
assist-setting-archiveInstructions-help = Explain how you organize mail. The AI context strategy combines these instructions with matching sender rules and related message previews. Default folders are never inferred destinations.
assist-setting-archiveRules = Sender and domain rules
assist-setting-archiveRules-help = Add instructions for all senders, one exact sender, or one exact domain. Matching enabled rules apply in list order, after the general instructions.
assist-setting-triggers = Automation rules
assist-setting-triggers-help = Each trigger starts disabled. Incoming-mail rules run only while this workspace is open, at most once per cooldown. If several match an arrival, the first available rule runs. Incoming rules pause while a response is in progress. Actions always need review.
assist-archive-rule = Archiving rule
assist-rule-enabled = Enabled
assist-rule-match = Match
assist-match-all = All senders
assist-match-sender = Exact sender address
assist-match-domain = Exact sender domain
assist-rule-pattern = Sender address or domain
assist-rule-prompt = Instructions
assist-remove-rule = Remove rule
assist-add-archive-rule = Add archiving rule
assist-rule-default-prompt = Prefer the folder used for related messages.
assist-trigger-name = Rule name
assist-trigger-event = Run when
assist-trigger-manual = Run manually
assist-trigger-incoming = New mail arrives
assist-trigger-cooldown = Wait between runs (minutes)
assist-add-trigger = Add prompt trigger
assist-trigger-default-name = New automation rule
assist-trigger-default-prompt = Recap these messages and propose any useful next steps.
assist-save-rules = Save rules
assist-invalid-rules = Check rule fields, unique IDs and limits before saving.
assist-action-unavailable = This action is unavailable, disabled by policy, or has invalid parameters. Check AI assistant settings.
assist-action-completed = Request processed by your mailbox. Check the message list for changes. Completed archive actions have an Undo control.
assist-search-opened = Search results are ready in your mailbox. Select messages in the context picker before sharing them with the assistant.
assist-index-completed = Index rebuild finished: { $indexed } messages indexed, { $failed } failed.
assist-run-trigger = Run { $name }
assist-dismiss-result = Dismiss result
assist-review-action-title = Review assistant action
assist-review-action-help = Check the tool and exact parameters below. Confirming performs this action using your mailbox permissions. Email content can influence suggestions; verify the destination and affected messages.
assist-confirm-action = Confirm action
assist-action-failed = The action could not be completed. It may be unavailable, locked, or belong to a mailbox that has changed. Check the mailbox before retrying.
assist-include-context = Include selected context ({ $count })
assist-clear-chat = Clear conversation
assist-stop = Stop response
assist-context-picker = Message context ({ $count } selected)
assist-context-picker-help = Choose subjects and previews from the current mailbox list or search results. Only selected items are shared. Bodies and attachments are excluded.
assist-tools-title = Available tools and permissions
assist-tool-enabled = Allowed with review
assist-tool-disabled = Disabled in settings

assist-setting-enabled = Enable AI Assistant
assist-setting-enabled-help = Turn the Assistant on or off for your mailbox. You can turn it back on from Appearance.
assist-enable-section = AI Assistant
assist-enable-help = Turn the Assistant back on to use it and see its settings.

assist-index-status = Search index: { $documents } documents / { $messages } indexable messages. { $busy }
assist-index-busy = A rebuild is running.
assist-index-idle = No rebuild is running.

assist-tool-drafts-create = Create a draft for review
assist-tool-mail-search = Search messages
assist-tool-mail-read = Open a message
assist-tool-folders-list = List my folders
assist-tool-mail-archive = Archive messages
assist-tool-mail-smartArchive = Smart Archive messages
assist-tool-settings-list = Show supported preferences
assist-tool-settings-set = Change a preference
assist-tool-index-status = Check my search index
assist-tool-index-rebuild = Rebuild my search index
assist-tool-triggers-list = Show my prompt triggers
assist-tool-triggers-run = Run a prompt trigger
assist-review-messages = Messages affected: { $count }
assist-review-current-value = Current value: { $value }
assist-review-new-value = New value: { $value }
assist-review-draft-help = This opens a draft in the composer. Review the recipients and content before sending.
assist-review-parameters = Exact action parameters

assist-share-result = Continue with these results
assist-share-result-help = Continue shares these results with your configured provider. Search and message results include bounded subjects, senders and previews. No further action runs without review.

assist-trigger-wait = This trigger is waiting for its minimum interval or for the current response to finish. Try again later.

assist-turn-context = Context items selected for this turn: { $count }
assist-turn-disclosure = What was shared for this reply
assist-turn-withheld = Withheld by the gateway

assist-tab-general = Chat and privacy
assist-tab-permissions = What it can do
assist-tab-archive = Archiving
assist-tab-admin-policy = Deployment policies
assist-tab-profiles = Providers, assignments and limits

assist-limits-title = Request and token budgets
assist-limits-help = Zero means unlimited. Five-hour windows use fixed UTC buckets; weeks reset Monday at 00:00 UTC. Both profile and user limits apply. Tokens include input and output. Requests reserve estimated input plus the planned reply allowance; missing provider usage or abandoned streams retain that reservation. Official subscription clients do not enforce the reply cap: reported excess is charged afterward and may exceed a budget. These budgets are separate from provider subscription allowances.
assist-limits-invalid = Check integer request and token limits and the positive output limit.
assist-limit-requestsPerMinute = Requests per minute
assist-limit-requestsPer5h = Requests per five hours
assist-limit-requestsPerWeek = Requests per week
assist-limit-tokensPer5h = Chat tokens per five hours
assist-limit-tokensPerWeek = Chat tokens per week
assist-limit-maxOutputTokens = Maximum output tokens per reply
assist-usage-title = Profile and usage
assist-usage-refresh = Refresh usage
assist-usage-unavailable = Usage could not be loaded for this mailbox.
assist-usage-profile = Assigned profile: { $profile }
assist-usage-deployment = Deployment default
assist-usage-unlimited = Unlimited
assist-usage-assist-requests-minute = Requests this minute: { $used } / { $limit }. Resets { $reset }.
assist-usage-assist-requests-fivehour = Requests this five-hour window: { $used } / { $limit }. Resets { $reset }.
assist-usage-assist-requests-week = Requests this week: { $used } / { $limit }. Resets { $reset }.
assist-usage-assist-tokens-fivehour = Tokens used or reserved this five-hour window: { $used } / { $limit }. Resets { $reset }.
assist-usage-assist-tokens-week = Tokens used or reserved this week: { $used } / { $limit }. Resets { $reset }.

assist-streaming-toggle = Stream replies as they arrive

assist-chat-new-title = New chat

assist-chat-new = New chat

assist-chat-float = Float or reattach chat

assist-chat-tabs = Assistant conversations

assist-chat-rename = Rename { $name }

assist-chat-rename-short = Rename

assist-chat-close = Close { $name }

assist-chat-title = Conversation title

assist-chat-save-title = Save title

assist-chat-history = Private chat history

assist-chat-reopen = Reopen

assist-chat-delete-history = Delete saved conversation

assist-chat-history-help = History is encrypted on this device and scoped to this mailbox. Conversations expire after { $days } days of inactivity. Closing a tab keeps its saved conversation.

assist-chat-loading-history = Opening private chat history…

assist-chat-tab-limit = Close a conversation tab before opening another. Your limit is { $count } tabs.

assist-history-unavailable = Private history could not be saved or opened. This conversation remains in memory; no plaintext copy is stored.

assist-agent-settings-title = Tasks and approvals

assist-agent-admin-allows-bypass = Your administrator permits skipping confirmation for actions you have allowed.

assist-agent-admin-forbids-bypass = Your administrator requires action confirmations. You cannot override this restriction.

assist-agent-admin-allows-destructive = Your administrator permits you to enable destructive assistant tools.

assist-agent-admin-forbids-destructive = Delete and empty-folder assistant tools are disabled by your administrator.

assist-agent-active = Agent mode: { $steps } of { $max } action steps used. Allowed tool results may be shared with your configured provider.

assist-agent-review-mode = Chat mode: proposals wait for your review. Enable Agent mode in Settings for bounded, multi-step workflows.

assist-agent-next-step = Continue agent workflow with tool results

assist-agent-limit = The agent reached its configured action-step limit. Start a new request to continue.

assist-agent-stop = Stop agent workflow

assist-agent-stopped = The agent workflow is stopped. An action already in progress may finish; no further action will start.

assist-selection-changed = Selected messages: { $count }

assist-empty-review-opened = The mailbox’s folder confirmation is open. Nothing is emptied until you confirm its current count and outcome.

assist-empty-completed = The native folder-empty operation finished. Check the mailbox for the final result.

assist-unsubscribe-one-click = The list’s one-click unsubscribe request succeeded.

assist-unsubscribe-draft = An unsubscribe draft is open in the composer. Review it and send it using the normal Outbox controls.

assist-unsubscribe-reader = This list requires confirmation on its website. The message reader is open; use its Unsubscribe controls to review the link.

assist-review-destructive = This can move messages to Trash or, when emptying certain folders, delete them permanently. Check the affected messages and native confirmation carefully.

assist-review-unsubscribe = The unsubscribe destination is read from the message’s authenticated mailbox data. One-click requests use the app’s proxy. A mail-based unsubscribe opens a draft for you to send.

assist-tool-mail-related = Find related messages from this sender

assist-tool-mail-move = Move messages to a folder

assist-tool-mail-markRead = Mark messages read or unread

assist-tool-mail-delete = Delete messages to Trash

assist-tool-mail-unsubscribe = Unsubscribe using this message

assist-tool-selection-set = Select specific messages

assist-tool-selection-all = Select all messages in the current view

assist-tool-selection-clear = Clear message selection

assist-tool-folders-empty = Empty a folder with native confirmation

assist-tool-outbox-list = Check my Outbox

assist-setting-streaming = Show replies as they arrive

assist-setting-streaming-help = Turn this off to display each reply when it is complete.

assist-setting-chatHistory = Keep private chat history

assist-setting-chatHistory-help = Save completed conversations in the encrypted private device vault. Turning this off clears saved history for this mailbox. There is no plaintext storage fallback.

assist-setting-chatHistoryDays = Keep chat history for (days)

assist-setting-chatHistoryDays-help = Keep encrypted conversation history for 1 to 3,650 days of inactivity.

assist-setting-maxChatTabs = Open chats at once

assist-setting-maxChatTabs-help = Allow 1 to 20 independent conversation tabs. Closing a tab stops its pending response and retains saved history when enabled.

assist-setting-allowDictation = Dictate chat messages

assist-setting-allowDictation-help = Offer push-to-talk dictation. Server transcription still requires the assigned gateway’s dictation capability; browser speech recognition follows browser microphone permission.

assist-setting-allowFloating = Open chats in a separate window

assist-setting-allowFloating-help = Use the app’s existing detached workspace window, with the same theme, account boundary and conversation state.

assist-setting-agentMode = Work through multiple steps

assist-setting-agentMode-help = Continue a bounded workflow using allowed tool results. Results may be shared automatically with your configured provider. Actions still require confirmation unless both administrator and user policies explicitly permit skipping it.

assist-setting-skipConfirmations = Ask less often for approval

assist-setting-skipConfirmations-help = Requires administrator permission and Agent mode. This skips the assistant review only. Mailbox rights, administrator restrictions, sending controls, folder-empty confirmation and unsubscribe review still apply.

assist-setting-allowDelete = Move messages to Trash and empty folders

assist-setting-allowDelete-help = Requires administrator permission for destructive assistant tools. Message deletion uses Trash and normal Undo; emptying a folder retains its native count and permanent-deletion confirmation.

assist-setting-allowOrganize = Move, mark and select messages

assist-setting-allowOrganize-help = Permit reviewed moving, marking read or unread, selecting specific messages, selecting the current view and clearing selection. Bulk tool arguments are bounded to 50 explicit IDs.

assist-setting-allowUnsubscribe = Help unsubscribe from mailing lists

assist-setting-allowUnsubscribe-help = Derive unsubscribe destinations from a message’s list headers. One-click goes through the app proxy; mail-based methods open a draft, and website methods use reader link review.

assist-setting-allowDraft = Write email drafts

assist-setting-allowDraft-help = Open assistant-proposed text in the normal composer. The assistant never submits a draft for sending.

assist-setting-allowOutbox = Check queued messages

assist-setting-allowOutbox-help = Read bounded submission status and subjects. This tool cannot release, retry, cancel or send queued messages.

assist-setting-allowReadBody = Read message text with approval

assist-setting-allowReadBody-help = When you review a Read message action, include up to 12,000 characters of server-held plain text in its result. Selected-context sharing and gateway data ceilings still apply. Decrypted client-only content is not fetched.

assist-setting-agentMaxSteps = Actions per request

assist-setting-agentMaxSteps-help = Stop after 1 to 20 tool-action steps per request. A new explicit request starts a fresh limit.

assist-subscription-title = Subscription connection

assist-subscription-help = Connect your own subscription through the assigned official client. Provider plan limits are separate from Mailwoman’s application budgets.

assist-subscription-codex = ChatGPT / Codex subscription

assist-subscription-claude = Claude subscription through Claude Code

assist-subscription-own-account = your authenticated account

assist-subscription-connected = Connected as { $account }.

assist-subscription-disconnected = No authenticated subscription is connected.

assist-subscription-client-unavailable = The official client is unavailable or not authenticated. Check your assigned profile and approved executable with your administrator.

assist-subscription-failed = The subscription connection could not be updated. Check the assigned profile and client, then refresh.

assist-subscription-device-help = Open the official sign-in page and enter this device code. The app checks for completion until the code expires.

assist-subscription-open-login = Open official sign-in

assist-subscription-expires = Device code expires { $date }.

assist-subscription-window = { $percent }% used in the { $minutes }-minute provider window. Resets { $reset }.

assist-subscription-claude-token-help = Run claude setup-token in your own authenticated terminal, then paste the resulting setup token. It is encrypted on the server, never returned, and cleared from this input after submission.

assist-subscription-setup-token = Claude setup token

assist-subscription-connect = Connect subscription

assist-subscription-refresh = Refresh connection

assist-subscription-disconnect = Disconnect subscription

assist-subscription-disconnect-title = Disconnect this subscription?

assist-subscription-disconnect-help = Clears only this user and profile’s isolated credentials and pending login. The user can connect again later.

assist-stats-title = AI activity and performance

assist-stats-help = Content-free request totals and trends. Message content, prompts and responses are never included in these statistics.

assist-stats-loading = Loading AI statistics…

assist-stats-unavailable = AI statistics are unavailable. Try refreshing.

assist-stats-window = Last { $days } days · active requests reflect this server process only.

assist-stats-accounting = Token totals use reported usage or estimated reservations. Estimated requests identify the latter. Latency percentiles are histogram bucket upper bounds.

assist-stats-empty = No AI requests in this period.

assist-stats-profiles = Most active profiles

assist-stats-users = Most active users

assist-stats-tokens = Total tokens

assist-stats-requests = Requests

assist-stats-completed = Completed

assist-stats-errors = Errors

assist-stats-cancelled = Cancelled

assist-stats-blocked = Blocked

assist-stats-active = Active on this process

assist-stats-inputTokens = Input tokens

assist-stats-outputTokens = Output tokens

assist-stats-estimatedRequests = Estimated usage requests

assist-stats-latencyMeanMs = Mean latency

assist-stats-latencyP50Ms = P50 latency (upper bound)

assist-stats-latencyP95Ms = P95 latency (upper bound)

assist-review-unsubscribe-target = Reviewed unsubscribe method: { $method }. If this destination changes, the action is refused.

assist-stats-latency-tail = Over 10 minutes

assist-stats-profile = Profile
assist-stats-user = User

assist-goal-title = Goals and tasks
assist-goal-help = Run bounded action chains with your existing permissions. Paused or restored goals require Resume. Stop prevents later steps; an in-flight mailbox change may finish.
assist-goal-objective = Objective
assist-goal-start = Start goal
assist-goal-pause = Pause
assist-goal-resume = Resume
assist-goal-cancel = Cancel goal
assist-goal-progress = { $turns } model turns · { $steps } action attempts · { $retries } retries
assist-goal-tasks = Task chain
assist-goal-activity = Activity summary
assist-goal-activity-help = Host-recorded actions and outcomes. Private model reasoning is never shown or stored here.
assist-goal-saved = Saved goals
assist-goal-storage-error = Encrypted goal storage is unavailable. Progress is available only while this workspace stays open.
assist-goal-source-error = A verified mailbox and storage authority are required to save this goal.
assist-goal-retrying = Retrying the interrupted model request
assist-task-dependencies = After: { $tasks }
assist-config-title = Presets
assist-tool-todo-list = List goal tasks
assist-tool-todo-plan = Plan a task chain
assist-tool-todo-update = Update a task
assist-tool-goal-status = Read goal progress
assist-setting-configurations = Customize a preset
assist-setting-configurations-help = Choose how the Assistant replies and which permitted actions it can use.
assist-setting-activeConfiguration = Preset in use
assist-setting-activeConfiguration-help = Choose a built-in preset or one you have customized.
assist-goal-status-running = Running
assist-goal-status-waiting-permission = Waiting for approval
assist-goal-status-paused = Paused
assist-goal-status-blocked = Blocked; review or resume required
assist-goal-status-completed = Completed
assist-goal-status-cancelled = Cancelled
assist-goal-status-limited = Limit reached
assist-task-status-pending = Pending
assist-task-status-running = In progress
assist-task-status-completed = Completed
assist-task-status-blocked = Blocked
assist-goal-event-started = Goal started or resumed
assist-goal-event-turn = Model turn started
assist-goal-event-review = Action awaiting approval
assist-goal-event-tool = Action attempted
assist-goal-event-retry = Model request retry
assist-goal-event-paused = Goal paused
assist-goal-event-blocked = Goal blocked or declined
assist-goal-event-completed = Goal completed
assist-goal-event-cancelled = Goal cancelled
assist-goal-event-limited = Configured limit reached
assist-setting-agentGoals = Work towards a goal
assist-setting-agentGoals-help = Continue active goals until complete, blocked, stopped or a configured limit is reached.
assist-setting-agentPersistence = Save goals to resume later
assist-setting-agentPersistence-help = Keep bounded goal and task state in encrypted browser storage. Restored goals always require explicit Resume.
assist-setting-activitySummaries = Show progress and completed actions
assist-setting-activitySummaries-help = Show host-recorded actions and outcomes, without private model reasoning.
assist-setting-allowTaskTools = Plan and track tasks
assist-setting-allowTaskTools-help = Allow reviewed task plans, dependency chains, task updates and progress queries. This does not grant mailbox permissions.
assist-setting-agentGoalMaxTurns = AI requests per goal
assist-setting-agentGoalMaxTurns-help = Allow 1 to 100 model requests per goal, including failed requests. Default: 20.
assist-setting-agentGoalMaxRetries = Retries per goal
assist-setting-agentGoalMaxRetries-help = Allow 0 to 3 retries of failed model requests. Mailbox mutations are never automatically retried. Default: 1.
assist-setting-agentGoalRetentionDays = Keep saved goals for (days)
assist-setting-agentGoalRetentionDays-help = Keep encrypted goals for 1 to 3650 days. Default: 30.
assist-config-help = A preset sets the reply style and actions the Assistant can use within your permissions.
assist-config-active = Preset in use
assist-config-edit = Preset to edit
assist-config-copy = Copy and customize
assist-config-copy-name = { $name } copy
assist-config-delete = Delete preset
assist-config-preset-help = Built-in presets are read-only. Copy one to customize it.
assist-config-name = Preset name
assist-config-mode = How it works
assist-config-mode-chat = Chat and review each action
assist-config-mode-agent = Work through multiple steps
assist-config-personality = Reply style
assist-config-personality-balanced = Balanced
assist-config-personality-concise = Concise
assist-config-personality-friendly = Friendly
assist-config-personality-analytical = Analytical
assist-config-personality-custom = Custom instructions
assist-config-instructions = Instructions for this preset
assist-config-profile = Provider profile reference
assist-config-profile-help = This reference does not change your administrator-assigned provider or its access limits.
assist-config-profile-unresolved = Profile reference has not been verified here.
assist-config-confirmation = Action confirmation
assist-config-confirm-policy = Use default approvals
assist-config-confirm-always = Always ask for confirmation
assist-config-tools = Allowed actions
assist-config-tools-mail = Messages and drafts
assist-config-tools-folders = Folders and selection
assist-config-tools-preferences = Settings and search maintenance
assist-config-tools-tasks = Tasks and automation
assist-config-tool-confirmation = Ask for approval
assist-config-tool-confirmation-label = Approval for { $tool }
assist-config-preset-chat = Chat
assist-config-preset-triage = Triage
assist-config-preset-drafting = Drafting
assist-config-preset-research = Research
assist-config-preset-organizing = Organizing

assist-translate-message = Translate message with AI
assist-translate-message-share = Translating shares the subject and message text with your configured AI provider.
assist-translate-message-unavailable = Message text is unavailable. Try again after the message finishes loading.
assist-translate-message-withheld = Your AI provider could not receive this message under the current sharing policy.

assist-automatic-translation = AI translation
assist-setting-autoTranslateMessages = Automatically translate opened messages
assist-setting-autoTranslateMessages-help = Opt in to translate opened messages into the app language. When message sharing is allowed, the subject and body are sent to your configured AI provider.
