---
title: AI assistant in the admin console
screen: true
---

# AI assistant

The **AI assistant** page sets which AI endpoint the server sends assistant requests to, which capabilities users may use, and how much mail content may leave the server. Mailwoman includes no model and no default provider: with no endpoint the assistant is off and nothing is sent. This page describes the screen. What is sent for each feature, the order in which the controls apply and what is recorded are described in [AI assistant: data flows and controls](/assist); users' side is in [Using the AI assistant](/user/assist).

![The AI assistant page of the administration console: the running status, the endpoint, the capabilities, the data limits, the rate limit and the provider profiles.](/screenshots/admin-ops/opsc-assist-screen.webp){.mw-shot}

The line at the top reports what the running server does, for example **The AI assistant is running. Requests go to** and the host, **The AI assistant is off. Every AI assistant request is refused.**, or **The AI assistant is not running. The saved configuration takes effect when the server restarts.** The endpoint, capabilities and data limits are read when the server starts, so each of those fields says **Applies after the server restarts.** The form is offered only once the stored configuration has been read, so defaults never overwrite it. If the stored key does not open with the server's key (`MW_SERVER_KEY`), the page says so, the assistant is off, and you fill in the form including the API key and save.

## Before you start

- You need the console permission `ai_assistant.read` to see the page.
- Decide whether the endpoint is hosted by someone else. Everything the assistant sends goes to that endpoint; see [AI assistant: data flows and controls](/assist).

## Stop or resume the assistant

**Stop the AI assistant now** asks for confirmation (**Stop the AI assistant for everyone?**), then refuses every assistant request for every user at once. The configuration is kept and the stop survives restarts. **Turn the AI assistant on** reverses it; if the server started with the assistant off, turning it on takes effect when the server restarts.

## Set the endpoint

1. <a id="kind"></a> Under **Endpoint**, choose the **Endpoint type**: **None**, **OpenAI-compatible**, **Anthropic** or **Local program**. **None** turns the endpoint off without stopping the assistant.

2. <a id="baseUrl"></a> Enter the **Base URL**. It is required for an OpenAI-compatible endpoint and starts with `http://` or `https://`; for Anthropic it is optional and empty uses the provider's address.

3. <a id="apiKey"></a> Enter the **API key**. It is write-only. With a key stored the page says **A key is stored. The server does not show it again.** and offers **Replace the API key** and **Remove the stored key**. The server keeps a stored key only while the endpoint type and base URL stay the same; after either changes, the page asks for a key for the new endpoint and saving without one stores no key.

4. <a id="models"></a> Set the models. For OpenAI-compatible: **Chat model**, **Embedding model** and **Speech-to-text model**. For Anthropic: **Model**, **API version** and **Maximum reply tokens**. Empty fields show **Server default**.

![The Endpoint group of the AI assistant page: endpoint type, base URL, the stored API key, and the chat, embedding and speech-to-text models.](/screenshots/admin-ops/opsc-assist-endpoint.webp){.mw-crop}

1. **Endpoint type**.
2. **Base URL**.
3. **Remove the stored key**.
4. **Chat model**, with the embedding and speech-to-text models beside it.
{.mw-callouts}

<a id="program"></a>
### Local program

A **Local program** is offered only when `MW_ASSIST_LOCAL_PROGRAMS` lists the program's absolute path where the server starts (separate several paths with commas), and the server was restarted. The server starts the program for each request and passes the request, including the message text, on its standard input; **Arguments, one per line** are passed one per argument, without a shell. A stored program that is no longer listed shows **(not listed)** and the page refuses to save it, with **The configuration was not saved because the server does not allow this program.** from the server if it is submitted anyway. With a local program nothing leaves the server.

<a id="capabilityGrants"></a>
## Capabilities

Under **Capabilities**, tick what users may use: **Summarize**, **Draft and rewrite**, **Grammar**, **Dictation**, **Semantic search**, **Auto-tag**, **Recap** and **AI assistant chat**. Only the ticked capabilities can be used. The web app has no control that calls **Summarize** or **Recap**.

::: warning Auto-tag sends mail without being asked
While **Auto-tag** is ticked, the subject and preview of every message a user opens are sent to the endpoint each time it is opened, without the user asking. Leave it unticked if opening a message must not contact the endpoint.
:::

## Data limits

Under **Data limits**, these limits apply to every request whatever the capability. They apply to the mail content the web app labels with its account, folder and kind; see [AI assistant: data flows and controls](/assist) for what that does and does not guarantee.

-  <a id="accounts"></a>**Account ids whose mail may be sent**: with none listed, no mail content is sent to the endpoint; only prompts and audio go out.

-  <a id="folders"></a>**Folder ids to limit sending to**: with none listed, every folder of the listed accounts is allowed.

-  <a id="includeE2ee"></a>**Allow end-to-end-encrypted content to be sent**: off by default; off withholds end-to-end-encrypted content from every request.

-  <a id="includeAttachments"></a>**Allow attachments to be sent**: off by default; off withholds attachments from every request.

## Rate limit

<a id="rateLimitPerMin"></a>
The **Rate limit** group shows **Requests per minute** ([`assistant.rateLimitPerMin`](/admin/settings#assistant.ratelimitpermin)). The server reads the saved value when it starts, so a change applies after a restart. When `MW_ASSIST_RATE_LIMIT_PER_MIN` is set where the server starts, it wins over the saved value and the field is disabled.

![The Rate limit group of the AI assistant page with the text that the server applies only MW_ASSIST_RATE_LIMIT_PER_MIN and the Requests per minute field.](/screenshots/admin-ops/opsc-assist-limits.webp){.mw-crop}

The image was taken before the saved value was applied; its text and the hints **Applies within 30 seconds** and **Default: 0 (refuses every request)** describe the earlier behaviour.

The limit counts outbound requests per account per minute. `0` (the default) means no limit, for the saved value and for the variable alike. A chat turn counts 1; a semantic search on an empty cache counts up to 33. A request over the limit is answered `429`.

<a id="dailyLimit"></a>
The daily limit [`limit.ai_calls_per_day`](/admin/settings#limit.ai_calls_per_day) (deployment, domain or one user; set in the feature editor or under **Settings**) counts assistant requests (`/api/assist/invoke` and `/api/assist/transcribe`) per person per UTC day and applies at once. `0` means no limit. A request over it is answered `429` with `code: "limit.ai_calls_per_day"` and nothing is sent to the endpoint; a request the assistant refuses or that fails before the endpoint answers is not counted. Semantic search is not counted by the daily limit.

## Provider profiles

**Provider profiles** lets you keep several named endpoints and assign one to the whole deployment, to a domain or to one user. With no profile assigned, the endpoint above is used. Semantic search always uses the deployment endpoint.

![The Provider profiles section of the AI assistant page with no profiles yet and the Add profile button.](/screenshots/admin-ops/opsc-assist-profiles.webp){.mw-crop}

1. Choose **Add profile**, pick a **Preset**, and fill in the **Name**, **Endpoint URL**, **Model** and **API key**. **Request options** (**Maximum reply tokens**, **Temperature (0 to 2)**, **Time limit (ms)**) are optional.
2. Choose **Save profile**, then **Test profile**. The test sends a fixed prompt with no mail content and reports **Answered in** the time, or **Failed after** the time and the reason.
3. Under **Who uses which profile**, set the **Deployment default** and, in **By domain** and **By user**, the profile each uses. A user assigned a profile that no longer exists has no assistant.

An endpoint on this machine or the local network is refused until its exact host and port are listed under **Local endpoints** (**Grant**). Adding or removing one asks you to confirm that it is you (your password and second factor, or a passkey). Link-local and cloud metadata addresses can never be granted. Presets are marked **Tested against a local mock of this request format, not against the provider's live service.** or **Not tested.**

## Options

| Label | What it does | Default | Who can change it |
|---|---|---|---|
| **Requests per minute** ([`assistant.rateLimitPerMin`](/admin/settings#assistant.ratelimitpermin)) | Outbound requests per account per minute; read at server start; `MW_ASSIST_RATE_LIMIT_PER_MIN` wins when set | 0 (no limit) | Administrator |
| [`limit.ai_calls_per_day`](/admin/settings#limit.ai_calls_per_day) | Assistant requests per person per UTC day | 0 (no limit) | Administrator (deployment, domain or user) |
| **AI assistant** ([`assistant.enabled`](/admin/settings#assistant.enabled)) | Turns the assistant off for a domain or a user, below the deployment switch | On | Administrator, domain, user |
| [`assist.profile`](/admin/settings#assist.profile) | Which provider profile serves a user; empty means the deployment endpoint | Empty | Administrator (deployment, domain or user) |

## Troubleshooting

- **The AI assistant is not running. The configured program … is not listed in MW_ASSIST_LOCAL_PROGRAMS on the server, so the server did not start it.** Add the program's absolute path to `MW_ASSIST_LOCAL_PROGRAMS` and restart.
- **The AI assistant is on but not running because no usable endpoint is configured.** Choose an endpoint type other than **None** and fill in its required fields, then restart the server.
- **The stored AI assistant configuration cannot be read: its API key does not open with this server's key (MW_SERVER_KEY).** The configuration was saved under another key. Fill in the form, including the API key, and save.
- **Could not load the AI assistant configuration. Saving is disabled so the stored configuration is not overwritten.** Reload the page; the form stays disabled until the stored configuration has been read.
- Assistant requests answer `429`: the per-minute limit (`assistant.rateLimitPerMin` or `MW_ASSIST_RATE_LIMIT_PER_MIN`) or, with `code: "limit.ai_calls_per_day"`, the daily limit was reached.
- The assistant is off for one user or domain only: check `assistant.enabled` for that domain and user.

## Related

- [AI assistant: data flows and controls](/assist)
- [Using the AI assistant](/user/assist)
- [Outbound connections](/security/egress)
- [Settings reference](/admin/settings)

## User assistant policies and reviewed tools

The ordinary Settings registry exposes `assistant.enabled`, `assistant.instructions`, `assistant.includeMessageContext`, `assistant.contextLimit` (1–50), `assistant.historyLimit` (0–30), `assistant.allowSearch`, `assistant.allowArchive`, `assistant.allowSettings`, `assistant.allowIndexing`, `assistant.allowTriggers`, `assistant.archiveInstructions`, `assistant.archiveRules` and `assistant.triggers` at deployment, domain and user scope. Defaults and administrator locks use the same policy model as other preferences. Structured archive rules and prompt triggers have form editors, bounded field sizes, unique IDs and server validation. New rules and triggers start disabled in the editors.

Search defaults on; archive, preference mutation, index maintenance and triggers default off. Assistant tool actions require human review by default. Skipping ordinary confirmations requires both the administrator-only `assistant.allowBypass` grant and the user preference `assistant.skipConfirmations`; mailbox ACLs, policy locks and permanent-deletion confirmations still apply. The preference tool has a fixed allowlist of presentation and Smart Archive keys; it cannot change its own permissions, provider credentials, privacy ceilings or administrator controls. Existing provider profiles, consent, redaction, rate limits, content-free audit and server-proxied requests still apply. The AI Smart Archive strategy always reviews destinations, regardless of the normal Smart Archive confirmation preference. Its destination descriptions are tagged with folder scope before gateway redaction.

`GET /api/assist/index` and `POST /api/assist/index/rebuild` require an authenticated assistant-enabled session and effective `assistant.allowIndexing`. They derive the account from that session, accept no account selector, and never return other users’ index totals or rebuild progress. Rebuild runs in engine mode and uses the existing single-flight index maintenance lock. Responses are private and uncached.

Incoming-mail prompt triggers run only while the assistant workspace is mounted. They are not durable server jobs and never execute proposed mutations. The configured cooldown bounds their frequency within that workspace; provider limits remain the server-side backstop. Account switching clears the conversation and pending reviews.


## Profiles, budgets and statistics

The assistant configuration has separate deployment-policy and profile-management tabs. Profile management separates **Profiles**, **Assignments**, **User policies**, **Statistics** and **Local endpoints**. Assign profiles to deployment, domain or individual users; a profile's limits form a shared pool across its assigned users. User policies apply an additional per-person budget through `assistant.limits`.

Request limits cover one minute, five hours and one week; token budgets cover five hours and one week. Zero means unlimited. Five-hour buckets align to the UTC epoch and weeks begin Monday at 00:00 UTC. These application windows are separate from upstream subscription allowances. Requests reserve estimated input plus the planned output allowance before dispatch. Admitted attempts count even when the provider refuses them; known pre-generation rejections refund only their token reservation. Complete provider-reported usage replaces that reservation; missing usage, incomplete streams and cancellation retain it. Official subscription clients do not provide a hard per-turn output cap: actual reported excess is charged afterward and can exceed the configured budget. API reply caps are sent in the provider's supported request format. Dictation consumes request counts; no audio-token count is invented. Search embeddings use the deployment endpoint and the same user's request/token budget, without charging an unrelated chat profile.

**Statistics** shows seven-day request trends, completed/error/cancelled totals, quota blocks, active requests, input/output tokens, estimated requests and mean/P50/P95 latency. Administrators get deployment totals and the twenty most active profiles and users; ordinary users see their own totals in **Settings → AI assistant → Usage**. Counters and histogram buckets persist in the database. Active requests describe the current server process only. Percentiles are histogram upper bounds, with an explicit over-ten-minutes tail. Token totals include estimates where usage is unavailable. Prompts, message content, response text and credentials are absent from these metrics. Operational writes are best effort; a process crash or database failure may leave unfinished requests without a final outcome. These counters cover adapter dispatches; blocked counts cover the profile/user budgets above. Earlier consent, capability and gateway-limit refusals remain in their existing audit paths. Latency measures dispatch observation setup through stream completion, excluding mailbox context preparation and browser rendering.

The preset catalog contains 25 cloud-provider templates plus custom/local endpoints. Documentation links, dialect notes and verification labels distinguish configured request formats from live-service qualification. Saved profiles can discover supported model IDs where their endpoint supports it. For subscription setup and its separate authentication requirements, see [Claude and Codex subscriptions](/admin/ai-subscriptions).

Agent mode defaults on, with bounded goal continuation, local todo/task-chain tools, encrypted goal persistence and visible activity summaries. Users and administrators can disable these features, choose a chat-only configuration, adjust turn/action/retry limits and set retention. Goals restored after a reload require Resume. Activity summaries describe plans, tool outcomes and progress; they do not expose private chain-of-thought.

Built-in Chat, Triage, Drafting, Research and Organizing configurations combine a mode, personality, instructions and requested tools. Up to 20 custom configurations can request a narrower tool set or require additional confirmation. A configuration cannot grant permissions, bypass administrator locks or select a different provider from the assigned profile. Destructive tools require `assistant.allowDestructive` in addition to the relevant user capability. Permission bypass defaults off. Existing server-side feature grants, linked-mailbox scopes, content ceilings, consent, redaction and outbound-network controls remain authoritative.
