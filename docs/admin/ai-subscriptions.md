# AI subscription profiles

Mailwoman can use the official Claude Code client for a user's Claude subscription,
or the official Codex app-server for a user's ChatGPT subscription. These are
separate from API-key profiles and API billing. Each subscription profile belongs
to exactly one Mailwoman account; assign a different profile to each user.

Install a compatible native executable on the server and add its exact absolute
path to the administrator's approved local-program list. On Windows, approve the
native `.exe`, rather than a PowerShell or command wrapper. Select the subscription
mode, executable, credential base directory and owning account in the AI profile.
Use an operator-controlled private directory, with access restricted to the service
account. Mailwoman adds hashed account and profile directories below that base;
it never reads the service operator's existing CLI login. Unix directories are
created with mode 0700. On Windows, set the base directory's ACL before use.

Assign the profile to its owner using the AI policy settings. The owner's AI
connection panel shows connection status and login controls. A different signed-in
account, including an administrator testing another owner's profile, cannot use
that subscription identity.

For Claude, run the official `claude setup-token` flow yourself and paste the
resulting setup token into the owner's connection panel. Mailwoman seals it with
the server key and binds it to the profile, owner and approved client setup. The
official client's `auth status` confirms that subscription credentials are
configured; a successful profile test additionally checks that the subscription
can actually answer. No token is returned by the status API. Changing the owner
or client setup requires replacing or clearing the stored token.

For ChatGPT, choose Connect to start the official device-code login. Open the
displayed OpenAI verification page and enter the code. Mailwoman polls completion
and shows the account and the primary/secondary provider quota windows when the
installed client reports them. Logout cancels pending device login and asks the
isolated client to clear its credentials. Credentials remain in that profile's
private Codex directory. Back up, restrict and erase this directory as sensitive
account data; changing or deleting a profile does not delete its files automatically.

Chat responses stream through the existing privacy gateway. Claude runs with
built-in tools disabled and an empty, strict MCP configuration. Codex runs an
ephemeral read-only thread, with shell, files, web, image, app, MCP and agent tools
disabled in both startup configuration and a sanitized model catalog. Unexpected
native tool requests stop the response. Mailbox actions continue through
Mailwoman's reviewed action permissions rather than through native client tools.
Child processes receive isolated homes and a restricted environment; proxy and
certificate variables are retained, while inherited provider API keys are removed.

Subscription transports support text chat and streaming. Use an API profile for
embeddings or transcription. Mailwoman's per-user five-hour and weekly limits are
independent of the provider's reported subscription windows. Reported token usage
is charged to Mailwoman's accounting. Codex app-server does not currently expose
a documented hard per-turn output-token cap; an application budget must not be
described as an upstream generation guarantee.

The transport contract is covered by spawned-client fixtures for streaming,
authentication, usage, credential isolation and disabled tools. Deployment still
requires testing the installed official client version with the owner's real
subscription. Client updates can change supported models or protocol behavior;
use model discovery and the profile test after upgrades.

Official references: [Claude CLI](https://code.claude.com/docs/en/cli-reference),
[Claude subscription terms](https://code.claude.com/docs/en/legal-and-compliance),
[Codex app-server](https://developers.openai.com/codex/app-server/), and the
[Hermes Claude direct client integration](https://hermes-agent.nousresearch.com/marketplace/claude-subscription-directsdk).
