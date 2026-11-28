//! Official-client subscription transports. Clients are administrator allowlisted,
//! and each owner/profile gets separate credential and working directories.
//! Mail content is supplied only after the gateway has redacted it. The native
//! clients have no mailbox tools: Mailwoman still reviews every proposed action.
use crate::{AssistError, ChatPayload, ChatStream, EndpointAdapter, StreamChunk, TokenUsage};
use async_trait::async_trait;
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::{
    collections::VecDeque,
    path::{Component, Path, PathBuf},
    process::Stdio,
    sync::Arc,
    time::Duration,
};
use tokio::{
    io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
    process::{Child, ChildStdin, ChildStdout, Command},
    sync::mpsc,
};

const MAX_LINE: usize = 2 * 1024 * 1024;
const MAX_OUTPUT: usize = 4 * 1024 * 1024;
const REQUEST_TIMEOUT: Duration = Duration::from_secs(300);
fn failure(code: &str) -> AssistError {
    AssistError::Endpoint(format!("subscription: {code}"))
}
fn safe_text(value: &str, max: usize) -> bool {
    !value.is_empty() && value.len() <= max && !value.chars().any(char::is_control)
}
fn digest(value: &str) -> String {
    Sha256::digest(value.as_bytes())
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SubscriptionProvider {
    ClaudeCode,
    Codex,
}
impl SubscriptionProvider {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::ClaudeCode => "claude-code",
            Self::Codex => "codex",
        }
    }
}
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct SubscriptionConfig {
    pub provider: SubscriptionProvider,
    pub program: String,
    /// Administrator-controlled base; owner and profile hashes are always appended.
    pub credential_home: String,
    pub owner_account_id: String,
}
impl SubscriptionConfig {
    pub fn validate(&self) -> Result<(), String> {
        if !safe_text(&self.owner_account_id, 512) {
            return Err("subscription owner account ID is required".into());
        }
        for (name, value) in [
            ("program", &self.program),
            ("credentialHome", &self.credential_home),
        ] {
            let path = Path::new(value);
            if !safe_text(value, 2048)
                || !path.is_absolute()
                || path
                    .components()
                    .any(|part| matches!(part, Component::ParentDir | Component::CurDir))
            {
                return Err(format!(
                    "subscription {name} must be an absolute normalized path"
                ));
            }
        }
        Ok(())
    }
    pub fn owned_home(&self, profile_id: &str) -> Result<PathBuf, AssistError> {
        if !safe_text(profile_id, 128) {
            return Err(failure("invalid-profile"));
        }
        Ok(Path::new(&self.credential_home)
            .join(digest(&self.owner_account_id))
            .join(digest(profile_id)))
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceLogin {
    pub verification_url: String,
    pub user_code: String,
    pub expires_at: i64,
}
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SubscriptionStatus {
    pub configured: bool,
    pub provider: SubscriptionProvider,
    pub authenticated: bool,
    pub auth_method: Option<String>,
    pub account_label: Option<String>,
    pub login_status: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub login: Option<DeviceLogin>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rate_limits: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<&'static str>,
}
impl SubscriptionStatus {
    pub fn disconnected(provider: SubscriptionProvider) -> Self {
        Self {
            configured: true,
            provider,
            authenticated: false,
            auth_method: None,
            account_label: None,
            login_status: "none".into(),
            login: None,
            rate_limits: None,
            error: None,
        }
    }
}

#[derive(Clone)]
pub struct SubscriptionAdapter {
    config: SubscriptionConfig,
    home: PathBuf,
    model: String,
    token: Arc<String>,
}
impl std::fmt::Debug for SubscriptionAdapter {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("SubscriptionAdapter")
            .field("provider", &self.config.provider)
            .field("token", &"<redacted>")
            .finish()
    }
}
impl SubscriptionAdapter {
    /// The authenticated account, not a caller-supplied ID, must be supplied here.
    pub fn new(
        config: SubscriptionConfig,
        profile_id: &str,
        model: String,
        token: String,
        allowed_programs: &[String],
        authenticated_account: &str,
    ) -> Result<Self, AssistError> {
        config
            .validate()
            .map_err(|_| failure("invalid-configuration"))?;
        if authenticated_account != config.owner_account_id {
            return Err(failure("owner-mismatch"));
        }
        if !allowed_programs
            .iter()
            .any(|program| program == &config.program)
        {
            return Err(failure("program-not-allowed"));
        }
        if !safe_text(&model, 200) || token.len() > 4096 || token.chars().any(char::is_control) {
            return Err(failure("invalid-configuration"));
        }
        let home = config.owned_home(profile_id)?;
        ensure_private(&home)?;
        ensure_private(&home.join("work"))?;
        Ok(Self {
            config,
            home,
            model,
            token: Arc::new(token),
        })
    }
    pub fn provider(&self) -> SubscriptionProvider {
        self.config.provider
    }
    pub fn owner_key(&self) -> String {
        format!("{}:{}", self.config.provider.as_str(), self.home.display())
    }
    fn command(&self) -> Command {
        let mut command = Command::new(&self.config.program);
        command.env_clear();
        for key in [
            "PATH",
            "SystemRoot",
            "WINDIR",
            "SystemDrive",
            "TEMP",
            "TMP",
            "TMPDIR",
            "LANG",
            "LC_ALL",
            "SSL_CERT_FILE",
            "SSL_CERT_DIR",
            "HTTP_PROXY",
            "HTTPS_PROXY",
            "ALL_PROXY",
            "NO_PROXY",
        ] {
            if let Some(value) = std::env::var_os(key) {
                command.env(key, value);
            }
        }
        // No inherited provider key, credential helper, MCP configuration, or global
        // CLI home may silently switch billing or expose another person's credentials.
        command
            .env("HOME", &self.home)
            .env("USERPROFILE", &self.home)
            .env("CODEX_HOME", self.home.join("codex"))
            .env("CLAUDE_CONFIG_DIR", self.home.join("claude"));
        if self.config.provider == SubscriptionProvider::ClaudeCode && !self.token.is_empty() {
            command.env("CLAUDE_CODE_OAUTH_TOKEN", self.token.as_str());
        }
        command
            .current_dir(self.home.join("work"))
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .kill_on_drop(true);
        #[cfg(windows)]
        {
            command.creation_flags(0x0800_0000);
        }
        command
    }
    async fn small_command(&self, args: &[&str]) -> Result<Value, AssistError> {
        let mut command = self.command();
        command.args(args);
        let operation = async {
            let mut child = command.spawn().map_err(|_| failure("client-unavailable"))?;
            drop(child.stdin.take());
            let mut stdout = BufReader::new(
                child
                    .stdout
                    .take()
                    .ok_or_else(|| failure("client-unavailable"))?,
            );
            let mut total = String::new();
            while let Some(line) = bounded_line(&mut stdout).await? {
                if total.len() + line.len() > MAX_LINE {
                    return Err(failure("bad-client-response"));
                }
                total.push_str(&line);
            }
            let _ = child.wait().await;
            serde_json::from_str(&total).map_err(|_| failure("unsupported-client"))
        };
        tokio::time::timeout(Duration::from_secs(30), operation)
            .await
            .map_err(|_| failure("client-timeout"))?
    }
    async fn codex(&self, model_mode: bool) -> Result<Rpc, AssistError> {
        ensure_private(&self.home.join("codex"))?;
        let mut command = self.command();
        command.arg("app-server").arg("--stdio");
        // The isolated home intentionally has no user/project configuration. The
        // model catalog additionally removes native file/patch tool metadata.
        for value in [
            "features.shell_tool=false",
            "features.view_image=false",
            "features.multi_agent=false",
            "features.multi_agent_v2=false",
            "features.image_generation=false",
            "features.shell_snapshot=false",
            "features.skill_search=false",
            "features.tool_suggest=false",
            "features.request_permissions_tool=false",
            "features.sleep_tool=false",
            "web_search=\"disabled\"",
            "apps._default.enabled=false",
            "mcp_servers={}",
            "tools.update_plan=false",
            "tools.experimental_request_user_input=false",
            "notify=[]",
            "project_doc_max_bytes=0",
        ] {
            command.arg("-c").arg(value);
        }
        if model_mode {
            let catalog = self.model_catalog().await?;
            command.arg("-c").arg(format!(
                "model_catalog_json={}",
                serde_json::to_string(&catalog.to_string_lossy())
                    .map_err(|_| failure("invalid-configuration"))?
            ));
        }
        let child = command.spawn().map_err(|_| failure("client-unavailable"))?;
        let mut rpc = Rpc::new(child)?;
        rpc.call("initialize",json!({"clientInfo":{"name":"mailwoman","title":"Mailwoman subscription bridge","version":env!("CARGO_PKG_VERSION")},"capabilities":{"experimentalApi":true}})).await?;
        rpc.notify("initialized", json!({})).await?;
        Ok(rpc)
    }
    async fn model_catalog(&self) -> Result<PathBuf, AssistError> {
        let mut catalog = self
            .small_command(&["debug", "models", "--bundled"])
            .await?;
        let rows = catalog
            .get_mut("models")
            .and_then(Value::as_array_mut)
            .ok_or_else(|| failure("unsupported-client"))?;
        rows.retain(|row| row.get("slug").and_then(Value::as_str) == Some(&self.model));
        if rows.len() != 1 {
            return Err(failure("model-unavailable"));
        }
        for row in rows {
            row["shell_type"] = json!("disabled");
            row["apply_patch_tool_type"] = Value::Null;
            row["web_search_tool_type"] = Value::Null;
            row["experimental_supported_tools"] = json!([]);
            row["supports_search_tool"] = json!(false);
            row["include_skills_usage_instructions"] = json!(false);
            row["include_plugin_usage_instructions"] = json!(false);
            row["include_apps_usage_instructions"] = json!(false);
            row["node_repl_disabled"] = json!(true);
            row["tool_mode"] = json!("direct");
        }
        let path = self.home.join("mailwoman-models.json");
        std::fs::write(
            &path,
            serde_json::to_vec(&catalog).map_err(|_| failure("unsupported-client"))?,
        )
        .map_err(|_| failure("credential-storage-unavailable"))?;
        Ok(path)
    }
    pub async fn model_ids(&self) -> Result<Vec<String>, AssistError> {
        if self.provider() == SubscriptionProvider::ClaudeCode {
            return Ok(vec!["sonnet".into(), "opus".into(), "haiku".into()]);
        }
        let value = self
            .small_command(&["debug", "models", "--bundled"])
            .await?;
        let models = value
            .get("models")
            .and_then(Value::as_array)
            .ok_or_else(|| failure("unsupported-client"))?;
        Ok(models
            .iter()
            .filter_map(|row| row.get("slug").and_then(Value::as_str))
            .filter(|id| safe_text(id, 200))
            .take(1000)
            .map(str::to_owned)
            .collect())
    }
    pub async fn account_status(&self) -> Result<SubscriptionStatus, AssistError> {
        let mut status = SubscriptionStatus::disconnected(self.provider());
        match self.provider() {
            SubscriptionProvider::ClaudeCode => {
                let value = self.small_command(&["auth", "status"]).await?;
                let method = value.get("authMethod").and_then(Value::as_str);
                status.authenticated = value.get("loggedIn").and_then(Value::as_bool) == Some(true)
                    && matches!(method, Some("claude.ai" | "oauth_token"));
                status.auth_method = method.filter(|_| status.authenticated).map(str::to_owned);
                status.account_label = value
                    .get("email")
                    .and_then(Value::as_str)
                    .filter(|email| safe_text(email, 254))
                    .map(str::to_owned);
            }
            SubscriptionProvider::Codex => {
                let mut rpc = self.codex(false).await?;
                let account = rpc
                    .call("account/read", json!({"refreshToken":true}))
                    .await?;
                let account = &account["account"];
                status.authenticated = account["type"] == "chatgpt";
                status.auth_method = if status.authenticated {
                    Some("chatgpt".into())
                } else {
                    None
                };
                status.account_label = account
                    .get("email")
                    .and_then(Value::as_str)
                    .filter(|email| safe_text(email, 254))
                    .map(str::to_owned);
                if status.authenticated {
                    if let Ok(value) = rpc.call("account/rateLimits/read", json!({})).await {
                        status.rate_limits = Some(sanitize_limits(&value["rateLimits"]));
                    }
                }
                rpc.stop().await;
            }
        }
        if status.authenticated {
            status.login_status = "connected".into();
        }
        Ok(status)
    }
    pub async fn start_login(&self) -> Result<PendingLogin, AssistError> {
        if self.provider() != SubscriptionProvider::Codex {
            return Err(failure("setup-token-required"));
        }
        let mut rpc = self.codex(false).await?;
        let result = rpc
            .call("account/login/start", json!({"type":"chatgptDeviceCode"}))
            .await?;
        let verification_url = result["verificationUrl"]
            .as_str()
            .filter(|url| *url == "https://auth.openai.com/codex/device")
            .ok_or_else(|| failure("unsupported-client"))?
            .to_owned();
        let user_code = result["userCode"]
            .as_str()
            .filter(|code| safe_text(code, 64))
            .ok_or_else(|| failure("unsupported-client"))?
            .to_owned();
        let id = result["loginId"]
            .as_str()
            .filter(|id| safe_text(id, 128))
            .ok_or_else(|| failure("unsupported-client"))?
            .to_owned();
        Ok(PendingLogin {
            rpc,
            id,
            details: DeviceLogin {
                verification_url,
                user_code,
                expires_at: chrono::Utc::now().timestamp() + 900,
            },
        })
    }
    pub async fn logout(&self) -> Result<(), AssistError> {
        match self.provider() {
            SubscriptionProvider::ClaudeCode => {
                // Logout's human-readable output is not the JSON auth-status
                // contract. Check the exit status without capturing that text.
                let mut command = self.command();
                command
                    .args(["auth", "logout"])
                    .stdin(Stdio::null())
                    .stdout(Stdio::null());
                let status = tokio::time::timeout(Duration::from_secs(30), command.status())
                    .await
                    .map_err(|_| failure("client-timeout"))?
                    .map_err(|_| failure("client-unavailable"))?;
                if status.success() {
                    Ok(())
                } else {
                    Err(failure("logout-failed"))
                }
            }
            SubscriptionProvider::Codex => {
                let mut rpc = self.codex(false).await?;
                rpc.call("account/logout", json!({})).await?;
                rpc.stop().await;
                Ok(())
            }
        }
    }
    async fn claude_chat(
        &self,
        payload: &ChatPayload,
        tx: &mpsc::Sender<Result<StreamChunk, AssistError>>,
    ) -> Result<(), AssistError> {
        if !self.account_status().await?.authenticated {
            return Err(failure("not-authenticated"));
        }
        let mut command = self.command();
        command.args([
            "--print",
            "--output-format",
            "stream-json",
            "--verbose",
            "--include-partial-messages",
            "--tools",
            "",
            "--disallowedTools",
            "mcp__*",
            "--strict-mcp-config",
            "--mcp-config",
            "{\"mcpServers\":{}}",
            "--no-session-persistence",
            "--setting-sources",
            "",
            "--settings",
            "{\"disableAllHooks\":true}",
            "--model",
            &self.model,
        ]);
        if let Some(system) = &payload.system {
            command.arg("--system-prompt").arg(system);
        }
        let mut child = command.spawn().map_err(|_| failure("client-unavailable"))?;
        if let Some(mut stdin) = child.stdin.take() {
            stdin
                .write_all(payload.prompt.as_bytes())
                .await
                .map_err(|_| failure("client-unavailable"))?;
            drop(stdin);
        }
        let mut reader = BufReader::new(
            child
                .stdout
                .take()
                .ok_or_else(|| failure("client-unavailable"))?,
        );
        let mut output = 0usize;
        let mut saw_delta = false;
        loop {
            let value = read_json(&mut reader, Some(tx)).await?;
            let Some(value) = value else {
                break;
            };
            if value["type"] == "system"
                && value
                    .get("tools")
                    .and_then(Value::as_array)
                    .is_some_and(|tools| !tools.is_empty())
            {
                return Err(failure("client-tools-not-disabled"));
            }
            if value["type"] == "stream_event"
                && value.pointer("/event/type").and_then(Value::as_str)
                    == Some("content_block_delta")
            {
                if let Some(delta) = value.pointer("/event/delta/text").and_then(Value::as_str) {
                    output = output.saturating_add(delta.len());
                    if output > MAX_OUTPUT {
                        return Err(failure("output-limit"));
                    }
                    saw_delta = true;
                    tx.send(Ok(StreamChunk {
                        delta: delta.into(),
                        done: false,
                        usage: None,
                    }))
                    .await
                    .map_err(|_| failure("cancelled"))?;
                }
            }
            if value["type"] == "result" {
                if value["is_error"].as_bool() == Some(true) || value["subtype"] != "success" {
                    return Err(failure("provider-request-failed"));
                }
                if !saw_delta {
                    if let Some(text) = value["result"].as_str() {
                        if text.len() > MAX_OUTPUT {
                            return Err(failure("output-limit"));
                        }
                        tx.send(Ok(StreamChunk {
                            delta: text.into(),
                            done: false,
                            usage: None,
                        }))
                        .await
                        .map_err(|_| failure("cancelled"))?;
                    }
                }
                let usage = &value["usage"];
                let input = usage["input_tokens"].as_u64().map(|n| {
                    n.saturating_add(usage["cache_read_input_tokens"].as_u64().unwrap_or(0))
                        .saturating_add(usage["cache_creation_input_tokens"].as_u64().unwrap_or(0))
                });
                let output = usage["output_tokens"].as_u64();
                tx.send(Ok(StreamChunk {
                    delta: String::new(),
                    done: true,
                    usage: Some(TokenUsage { input, output }),
                }))
                .await
                .map_err(|_| failure("cancelled"))?;
                let _ = child.kill().await;
                let _ = child.wait().await;
                return Ok(());
            }
        }
        Err(failure("incomplete-client-response"))
    }
    async fn codex_chat(
        &self,
        payload: &ChatPayload,
        tx: &mpsc::Sender<Result<StreamChunk, AssistError>>,
    ) -> Result<(), AssistError> {
        let mut rpc = self.codex(true).await?;
        let account = rpc
            .call("account/read", json!({"refreshToken":true}))
            .await?;
        if account.pointer("/account/type").and_then(Value::as_str) != Some("chatgpt") {
            return Err(failure("not-authenticated"));
        }
        let result=rpc.call("thread/start",json!({"model":self.model,"baseInstructions":payload.system,"ephemeral":true,"cwd":self.home.join("work"),"approvalPolicy":"never","sandbox":"read-only","dynamicTools":[],"environments":[],"serviceName":"mailwoman","config":{"features":{"shell_tool":false,"view_image":false,"multi_agent":false,"multi_agent_v2":false,"image_generation":false},"web_search":"disabled","mcp_servers":{},"apps":{"_default":{"enabled":false}}}})).await?;
        let thread = result
            .pointer("/thread/id")
            .and_then(Value::as_str)
            .ok_or_else(|| failure("unsupported-client"))?;
        rpc.call("turn/start",json!({"threadId":thread,"input":[{"type":"text","text":payload.prompt}],"approvalPolicy":"never","sandboxPolicy":{"type":"readOnly","networkAccess":false}})).await?;
        let mut output = 0usize;
        let mut usage = None;
        loop {
            let value = tokio::select! {_ = tx.closed()=>return Err(failure("cancelled")),value=rpc.next()=>value?};
            if value.get("id").is_some() && value.get("method").is_some() {
                return Err(failure("client-tool-request-refused"));
            }
            match value["method"].as_str().unwrap_or("") {
                "item/agentMessage/delta" => {
                    if let Some(delta) = value.pointer("/params/delta").and_then(Value::as_str) {
                        output = output.saturating_add(delta.len());
                        if output > MAX_OUTPUT {
                            return Err(failure("output-limit"));
                        }
                        tx.send(Ok(StreamChunk {
                            delta: delta.into(),
                            done: false,
                            usage: None,
                        }))
                        .await
                        .map_err(|_| failure("cancelled"))?;
                    }
                }
                "thread/tokenUsage/updated" => {
                    usage = Some(codex_token_usage(&value["params"]["tokenUsage"]));
                }
                "item/started" => {
                    let kind = value
                        .pointer("/params/item/type")
                        .and_then(Value::as_str)
                        .unwrap_or("");
                    if !matches!(
                        kind,
                        "userMessage" | "agentMessage" | "reasoning" | "plan" | "compaction"
                    ) {
                        return Err(failure("client-tools-not-disabled"));
                    }
                }
                "turn/completed" => {
                    if value.pointer("/params/turn/status").and_then(Value::as_str)
                        != Some("completed")
                    {
                        return Err(failure("provider-request-failed"));
                    }
                    tx.send(Ok(StreamChunk {
                        delta: String::new(),
                        done: true,
                        usage,
                    }))
                    .await
                    .map_err(|_| failure("cancelled"))?;
                    rpc.stop().await;
                    return Ok(());
                }
                "error" => return Err(failure("provider-request-failed")),
                _ => {}
            }
        }
    }
}
fn ensure_private(path: &Path) -> Result<(), AssistError> {
    std::fs::create_dir_all(path).map_err(|_| failure("credential-storage-unavailable"))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o700))
            .map_err(|_| failure("credential-storage-unavailable"))?;
    }
    Ok(())
}
fn sanitize_limits(value: &Value) -> Value {
    let mut out = serde_json::Map::new();
    for key in ["primary", "secondary"] {
        if let Some(window) = value.get(key).filter(|v| v.is_object()) {
            out.insert(key.into(),json!({"usedPercent":window["usedPercent"].as_f64(),"windowDurationMins":window["windowDurationMins"].as_i64(),"resetsAt":window["resetsAt"].as_i64()}));
        }
    }
    Value::Object(out)
}

fn codex_token_usage(value: &Value) -> TokenUsage {
    // Each transport call creates a fresh ephemeral thread. Its aggregate also
    // includes any internal inference or compaction before the final response.
    let value = value
        .get("total")
        .filter(|value| value.is_object())
        .unwrap_or(&value["last"]);
    TokenUsage {
        input: value["inputTokens"].as_u64(),
        output: value["outputTokens"].as_u64(),
    }
}
async fn bounded_line(reader: &mut BufReader<ChildStdout>) -> Result<Option<String>, AssistError> {
    let mut line = Vec::new();
    loop {
        let available = reader
            .fill_buf()
            .await
            .map_err(|_| failure("client-unavailable"))?;
        if available.is_empty() {
            break;
        }
        let size = available
            .iter()
            .position(|byte| *byte == b'\n')
            .map(|position| position + 1)
            .unwrap_or(available.len());
        if line.len() + size > MAX_LINE {
            return Err(failure("bad-client-response"));
        }
        let complete = available[size - 1] == b'\n';
        line.extend_from_slice(&available[..size]);
        reader.consume(size);
        if complete {
            break;
        }
    }
    if line.is_empty() {
        Ok(None)
    } else {
        String::from_utf8(line)
            .map(Some)
            .map_err(|_| failure("bad-client-response"))
    }
}
async fn read_json(
    reader: &mut BufReader<ChildStdout>,
    tx: Option<&mpsc::Sender<Result<StreamChunk, AssistError>>>,
) -> Result<Option<Value>, AssistError> {
    let line = if let Some(tx) = tx {
        tokio::select! {_ = tx.closed()=>return Err(failure("cancelled")),line=bounded_line(reader)=>line}
    } else {
        bounded_line(reader).await
    }?;
    line.map(|line| serde_json::from_str(&line).map_err(|_| failure("bad-client-response")))
        .transpose()
}
struct Rpc {
    child: Child,
    input: ChildStdin,
    output: BufReader<ChildStdout>,
    id: u64,
    pending: VecDeque<Value>,
}
impl Rpc {
    fn new(mut child: Child) -> Result<Self, AssistError> {
        let input = child
            .stdin
            .take()
            .ok_or_else(|| failure("client-unavailable"))?;
        let output = BufReader::new(
            child
                .stdout
                .take()
                .ok_or_else(|| failure("client-unavailable"))?,
        );
        Ok(Self {
            child,
            input,
            output,
            id: 0,
            pending: VecDeque::new(),
        })
    }
    async fn notify(&mut self, method: &str, params: Value) -> Result<(), AssistError> {
        self.write(&json!({"method":method,"params":params})).await
    }
    async fn write(&mut self, value: &Value) -> Result<(), AssistError> {
        let mut value = serde_json::to_vec(value).map_err(|_| failure("bad-client-request"))?;
        value.push(b'\n');
        self.input
            .write_all(&value)
            .await
            .map_err(|_| failure("client-unavailable"))?;
        self.input
            .flush()
            .await
            .map_err(|_| failure("client-unavailable"))
    }
    async fn call(&mut self, method: &str, params: Value) -> Result<Value, AssistError> {
        self.id += 1;
        let id = self.id;
        self.write(&json!({"id":id,"method":method,"params":params}))
            .await?;
        loop {
            let value = read_json(&mut self.output, None)
                .await?
                .ok_or_else(|| failure("incomplete-client-response"))?;
            if value["id"].as_u64() == Some(id) {
                if value.get("error").is_some() {
                    return Err(failure("client-request-refused"));
                }
                return value
                    .get("result")
                    .cloned()
                    .ok_or_else(|| failure("bad-client-response"));
            }
            if value.get("id").is_some() && value.get("method").is_some() {
                return Err(failure("client-tool-request-refused"));
            }
            if self.pending.len() >= 256 {
                return Err(failure("bad-client-response"));
            }
            self.pending.push_back(value);
        }
    }
    async fn next(&mut self) -> Result<Value, AssistError> {
        if let Some(value) = self.pending.pop_front() {
            return Ok(value);
        }
        read_json(&mut self.output, None)
            .await?
            .ok_or_else(|| failure("incomplete-client-response"))
    }
    async fn stop(&mut self) {
        let _ = self.child.kill().await;
        let _ = self.child.wait().await;
    }
}
pub struct PendingLogin {
    rpc: Rpc,
    id: String,
    pub details: DeviceLogin,
}
impl PendingLogin {
    pub async fn complete(mut self) -> Result<bool, AssistError> {
        let result = tokio::time::timeout(Duration::from_secs(900), async {
            loop {
                let value = self.rpc.next().await?;
                if value["method"] == "account/login/completed"
                    && value["params"]["loginId"].as_str() == Some(&self.id)
                {
                    return Ok(value["params"]["success"].as_bool() == Some(true));
                }
            }
        })
        .await
        .map_err(|_| failure("login-timeout"))?;
        self.rpc.stop().await;
        result
    }
}
#[async_trait]
impl EndpointAdapter for SubscriptionAdapter {
    async fn chat(&self, payload: &ChatPayload) -> crate::Result<ChatStream> {
        let (tx, rx) = mpsc::channel(32);
        let adapter = self.clone();
        let payload = payload.clone();
        tokio::spawn(async move {
            let result = tokio::time::timeout(REQUEST_TIMEOUT, async {
                match adapter.provider() {
                    SubscriptionProvider::ClaudeCode => adapter.claude_chat(&payload, &tx).await,
                    SubscriptionProvider::Codex => adapter.codex_chat(&payload, &tx).await,
                }
            })
            .await
            .unwrap_or_else(|_| Err(failure("client-timeout")));
            if let Err(error) = result {
                let _ = tx.send(Err(error)).await;
            }
        });
        Ok(futures_util::stream::unfold(rx, |mut rx| async {
            rx.recv().await.map(|value| (value, rx))
        })
        .boxed())
    }
    async fn embed(&self, _: &str) -> crate::Result<Vec<f32>> {
        Err(failure("embeddings-not-supported"))
    }
    async fn transcribe(&self, _: &[u8], _: &str) -> crate::Result<String> {
        Err(failure("dictation-not-supported"))
    }
    fn host(&self) -> String {
        match self.provider() {
            SubscriptionProvider::ClaudeCode => "claude-code-subscription".into(),
            SubscriptionProvider::Codex => "chatgpt-codex-subscription".into(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::OnceLock;
    fn fixture_program() -> String {
        static PROGRAM: OnceLock<String> = OnceLock::new();
        PROGRAM
            .get_or_init(|| {
                let directory = Path::new(env!("CARGO_MANIFEST_DIR"))
                    .join("../../.orchestration")
                    .join(format!("subscription-fixture-{}", std::process::id()));
                std::fs::create_dir_all(&directory).unwrap();
                let source = directory.join("client.rs");
                std::fs::write(&source, include_str!("subscription_fixture.rs.txt")).unwrap();
                let program = directory.join(if cfg!(windows) {
                    "client.exe"
                } else {
                    "client"
                });
                let result = std::process::Command::new("rustc")
                    .arg("--edition=2024")
                    .arg(&source)
                    .arg("-o")
                    .arg(&program)
                    .output()
                    .unwrap();
                assert!(
                    result.status.success(),
                    "fixture compilation failed: {}",
                    String::from_utf8_lossy(&result.stderr)
                );
                program
                    .canonicalize()
                    .unwrap()
                    .to_string_lossy()
                    .into_owned()
            })
            .clone()
    }
    fn client(provider: SubscriptionProvider) -> SubscriptionAdapter {
        let program = fixture_program();
        let base = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../.orchestration/subscription-test-homes");
        std::fs::create_dir_all(&base).unwrap();
        let base = base.canonicalize().unwrap();
        SubscriptionAdapter::new(
            SubscriptionConfig {
                provider,
                program: program.clone(),
                credential_home: base.to_string_lossy().into(),
                owner_account_id: "owner".into(),
            },
            provider.as_str(),
            "test-model".into(),
            "SETUP-SECRET".into(),
            &[program],
            "owner",
        )
        .unwrap()
    }
    #[test]
    fn credentials_are_owner_and_profile_scoped_and_paths_cannot_escape() {
        let config = SubscriptionConfig {
            provider: SubscriptionProvider::Codex,
            program: fixture_program(),
            credential_home: Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("../../.orchestration/credentials")
                .to_string_lossy()
                .into(),
            owner_account_id: "account/../../other".into(),
        };
        // The owner is hashed, not interpreted as a path, even for opaque JMAP IDs.
        let a = config.owned_home("p").unwrap();
        let b = SubscriptionConfig {
            owner_account_id: "other".into(),
            ..config.clone()
        }
        .owned_home("p")
        .unwrap();
        assert_ne!(a, b);
        assert_ne!(a, config.owned_home("different").unwrap());
        assert!(!a.to_string_lossy().contains("account/"));
        let bad = SubscriptionConfig {
            credential_home: "../escape".into(),
            ..config
        };
        assert!(bad.validate().is_err());
    }
    #[test]
    fn refuses_unapproved_programs_and_owner_mismatches_without_exposing_tokens() {
        let good = client(SubscriptionProvider::ClaudeCode);
        let config = good.config.clone();
        assert!(
            SubscriptionAdapter::new(
                config.clone(),
                "p",
                "m".into(),
                "SECRET".into(),
                &[],
                "owner"
            )
            .is_err()
        );
        assert!(
            SubscriptionAdapter::new(
                config.clone(),
                "p",
                "m".into(),
                "SECRET".into(),
                &[config.program.clone()],
                "someone-else"
            )
            .is_err()
        );
        assert!(!format!("{good:?}").contains("SETUP-SECRET"));
    }
    #[tokio::test]
    async fn claude_uses_disabled_tools_and_reports_subscription_usage() {
        let client = client(SubscriptionProvider::ClaudeCode);
        let status = client.account_status().await.unwrap();
        assert!(status.authenticated);
        assert_eq!(status.auth_method.as_deref(), Some("oauth_token"));
        let mut stream = client
            .chat(&ChatPayload {
                max_output_tokens: Some(32),
                system: Some("Mailwoman policy".into()),
                prompt: "A selected message preview".into(),
            })
            .await
            .unwrap();
        let mut text = String::new();
        let mut usage = None;
        while let Some(chunk) = stream.next().await {
            let chunk = chunk.unwrap();
            text.push_str(&chunk.delta);
            if chunk.done {
                usage = chunk.usage;
            }
        }
        assert_eq!(text, "Claude reply");
        assert_eq!(
            usage,
            Some(TokenUsage {
                input: Some(9),
                output: Some(3)
            })
        );
    }
    #[tokio::test]
    async fn codex_streams_with_no_native_io_tools_and_returns_reported_usage() {
        let client = client(SubscriptionProvider::Codex);
        let mut stream = client
            .chat(&ChatPayload {
                max_output_tokens: Some(32),
                system: Some("Mailwoman policy".into()),
                prompt: "A selected message preview".into(),
            })
            .await
            .unwrap();
        let mut text = String::new();
        let mut usage = None;
        while let Some(chunk) = stream.next().await {
            let chunk = chunk.unwrap();
            text.push_str(&chunk.delta);
            if chunk.done {
                usage = chunk.usage;
            }
        }
        assert_eq!(text, "Codex reply");
        assert_eq!(
            usage,
            Some(TokenUsage {
                input: Some(23),
                output: Some(8)
            })
        );
        let catalog: Value = serde_json::from_slice(
            &std::fs::read(client.home.join("mailwoman-models.json")).unwrap(),
        )
        .unwrap();
        assert_eq!(catalog["models"][0]["shell_type"], "disabled");
        assert!(catalog["models"][0]["apply_patch_tool_type"].is_null());
        assert_eq!(catalog["models"][0]["tool_mode"], "direct");
        assert_eq!(
            codex_token_usage(&json!({"last":{"inputTokens":11,"outputTokens":4}})),
            TokenUsage {
                input: Some(11),
                output: Some(4)
            }
        );
    }
    #[tokio::test]
    async fn auth_and_device_login_do_not_require_a_valid_chat_model() {
        let mut client = client(SubscriptionProvider::Codex);
        client.model = "model-not-yet-selected".into();
        let status = client.account_status().await.unwrap();
        assert!(status.authenticated);
        assert_eq!(
            status.rate_limits.unwrap()["primary"]["usedPercent"].as_f64(),
            Some(25.0)
        );
        assert_eq!(
            status.account_label.as_deref(),
            Some("subscriber@example.test")
        );
        let login = client.start_login().await.unwrap();
        assert_eq!(login.details.user_code, "TEST-1234");
        assert_eq!(
            login.details.verification_url,
            "https://auth.openai.com/codex/device"
        );
        assert!(login.complete().await.unwrap());
    }
    #[test]
    fn provider_limits_drop_unknown_fields() {
        let value = sanitize_limits(
            &json!({"primary":{"usedPercent":25,"windowDurationMins":300,"resetsAt":99},"token":"secret"}),
        );
        assert!(value.get("token").is_none());
    }
}
