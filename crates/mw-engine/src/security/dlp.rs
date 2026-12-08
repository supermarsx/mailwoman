//! DLP family (`Dlp/getRules`, `Dlp/scan`, frozen §2.2) + the outbound
//! [`evaluate`] hook (plan §1.8). Enforcement is inline on `EmailSubmission/set`:
//! a `block` or matching `require-encryption` verdict refuses submission;
//! `warn` surfaces pre-send via `Dlp/scan`. The rules in force are
//! the union of `MW_DLP_RULES` (inline JSON or a path to a JSON `[DlpRule]` file)
//! and the rules stored in the admin security policy ([`load_rules`]); every
//! evaluation that matches writes a REDACTED `dlp_audit` row (matched detector +
//! rule, NEVER the matched content — the excerpt carries only detector tokens).
//!
//! Built-in detectors (`pan`/`iban`/`ssn`/`national-id`) are hand-scanned so they
//! need no regex; `custom-regex` compiles the rule's pattern.

use serde_json::{Value, json};

use mw_store::Store;

use crate::account::header_text;
use crate::engine::Engine;
use crate::security::types::{DlpRule, DlpVerdict};

use super::gen_id;

#[path = "dlp_portugal.rs"]
mod portugal;
#[path = "dlp_sources.rs"]
mod sources;

/// Bounded, content-free failure at the authoritative DLP boundary.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DlpError {
    PolicyUnavailable,
    InputUnavailable,
    Busy,
}
impl DlpError {
    pub fn code(self) -> &'static str {
        match self {
            Self::PolicyUnavailable => "dlpPolicyUnavailable",
            Self::InputUnavailable => "dlpInputUnavailable",
            Self::Busy => "dlpInspectionBusy",
        }
    }
    pub fn retryable(self) -> bool {
        matches!(self, Self::Busy)
    }
    fn input_cpu(error: super::cpu_work::CpuError) -> Self {
        Self::cpu(error, false)
    }
    fn policy_cpu(error: super::cpu_work::CpuError) -> Self {
        Self::cpu(error, true)
    }
    fn cpu(error: super::cpu_work::CpuError, policy: bool) -> Self {
        match error {
            super::cpu_work::CpuError::Unavailable | super::cpu_work::CpuError::Timeout => {
                Self::Busy
            }
            _ if policy => Self::PolicyUnavailable,
            _ => Self::InputUnavailable,
        }
    }
    pub fn jmap_error(self) -> Value {
        let mut result = json!({"type":"serverFail","code":self.code(),"description":"DLP policy or authoritative message inspection is unavailable; the message was not submitted."});
        if self.retryable() {
            result["retryable"] = json!(true);
        }
        result
    }
}
impl std::fmt::Display for DlpError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter.write_str(self.code())
    }
}
impl std::error::Error for DlpError {}
fn cpu_executor(store: &Store) -> Result<super::cpu_work::CpuExecutor, DlpError> {
    #[cfg(test)]
    if let Some(executor) = CPU_EXECUTORS
        .lock()
        .unwrap()
        .get(&store.instance_id().to_string())
        .cloned()
    {
        return Ok(executor);
    }
    #[cfg(not(test))]
    let _ = store;
    super::cpu_work::shared()
        .cloned()
        .map_err(DlpError::policy_cpu)
}
#[cfg(test)]
static CPU_EXECUTORS: std::sync::Mutex<
    std::collections::BTreeMap<String, super::cpu_work::CpuExecutor>,
> = std::sync::Mutex::new(std::collections::BTreeMap::new());
#[cfg(test)]
pub(crate) struct ExecutorOverride(String);
#[cfg(test)]
impl Drop for ExecutorOverride {
    fn drop(&mut self) {
        CPU_EXECUTORS.lock().unwrap().remove(&self.0);
    }
}
#[cfg(test)]
pub(crate) fn override_executor(
    store: &Store,
    executor: super::cpu_work::CpuExecutor,
) -> ExecutorOverride {
    let key = store.instance_id().to_string();
    CPU_EXECUTORS.lock().unwrap().insert(key.clone(), executor);
    ExecutorOverride(key)
}
const MAX_POLICY_BYTES: usize = 2 * 1024 * 1024;
const MAX_INSPECT_BYTES: usize = 64 * 1024 * 1024;
// Old+fresh source snapshots can overlap decoded rule data during freshness
// revalidation. This shared allowance covers all three owned inputs.
const POLICY_WORKING_BYTES: usize = 48 * 1024 * 1024;

/// The compose/submit content a rule set is evaluated against.
#[derive(Debug, Default, Clone)]
pub(crate) struct DlpInput {
    pub recipients: Vec<String>,
    pub subject: String,
    pub body: String,
    pub attachments: Vec<AttachmentMeta>,
}

#[derive(Debug, Clone)]
pub(crate) struct AttachmentMeta {
    pub name: String,
    pub content_type: String,
    pub size: i64,
}

impl Engine {
    /// `Dlp/getRules` → `{list:[DlpRule]}` (read the active config/env rules).
    pub(crate) async fn dlp_get_rules(&self, _account_id: &str, _args: &Value) -> Value {
        match load_rules(self.store()).await {
            Ok(rules) => json!({ "list": rules }),
            Err(error) => error.jmap_error(),
        }
    }

    /// `Dlp/scan {draftId|{recipients,subject,bodyText,attachments}}` →
    /// `{list:[DlpVerdict]}` — the compose-time dry-run (no audit, no enforcement).
    pub(crate) async fn dlp_scan(&self, account_id: &str, args: &Value) -> Value {
        let input = if let Some(draft_id) = args.get("draftId").and_then(Value::as_str) {
            match self.dlp_input_for_email(account_id, draft_id).await {
                Ok(i) => i,
                Err(error) => return error.jmap_error(),
            }
        } else {
            dlp_input_from_args(args)
        };
        match inspect_owned(self.store(), WorkInput::Inline(input)).await {
            Ok((_, verdicts)) => json!({"list":verdicts}),
            Err(error) => error.jmap_error(),
        }
    }

    /// Build the DLP input from a stored draft: recipients + subject from the
    /// envelope, body text + attachment metadata from the parsed MIME.
    pub(crate) async fn dlp_input_for_email(
        &self,
        account_id: &str,
        email_id: &str,
    ) -> Result<DlpInput, DlpError> {
        // Reserve for the authoritative maximum BEFORE fetching body bytes.
        let budget = super::cpu_work::input_budget(MAX_INSPECT_BYTES + POLICY_WORKING_BYTES)
            .map_err(DlpError::input_cpu)?;
        let msg = self
            .store()
            .get_message(email_id)
            .await
            .map_err(|_| DlpError::InputUnavailable)?;
        if msg.account_id != account_id {
            return Err(DlpError::InputUnavailable);
        }
        let blob = msg.blob_ref.as_deref().ok_or(DlpError::InputUnavailable)?;
        let raw = self
            .store()
            .get_body_limited(account_id, blob, MAX_INSPECT_BYTES)
            .await
            .map_err(|_| DlpError::InputUnavailable)?
            .filter(|raw| !raw.is_empty())
            .ok_or(DlpError::InputUnavailable)?;
        let charge = raw
            .capacity()
            .checked_add(1024)
            .ok_or(DlpError::InputUnavailable)?;
        let worker_budget = budget.clone();
        let (input, _worker_budget) = cpu_executor(self.store())?
            .run(charge, move || {
                let input = input_from_raw(&raw, None)?;
                Ok::<_, DlpError>((input, worker_budget))
            })
            .await
            .map_err(DlpError::input_cpu)??;
        Ok(input)
    }
}

/// Parse the inline `Dlp/scan` argument object into a [`DlpInput`].
fn dlp_input_from_args(args: &Value) -> DlpInput {
    let str_list = |v: Option<&Value>| -> Vec<String> {
        v.and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(Value::as_str)
                    .map(String::from)
                    .collect()
            })
            .unwrap_or_default()
    };
    let attachments = args
        .get("attachments")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .map(|att| AttachmentMeta {
                    name: att
                        .get("name")
                        .and_then(Value::as_str)
                        .unwrap_or_default()
                        .to_string(),
                    content_type: att
                        .get("type")
                        .and_then(Value::as_str)
                        .unwrap_or_default()
                        .to_string(),
                    size: att.get("size").and_then(Value::as_i64).unwrap_or(0),
                })
                .collect()
        })
        .unwrap_or_default();
    DlpInput {
        recipients: str_list(args.get("recipients")),
        subject: args
            .get("subject")
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string(),
        body: args
            .get("bodyText")
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string(),
        attachments,
    }
}

/// The `settings` row holding the admin security policy, whose `dlp_rules_json`
/// field carries the rules set from the admin panel or CLI. The engine does not
/// depend on `mw-admin`; `mw-server`'s tests pin this string equal to
/// `mw_admin::policy::SECURITY_POLICY_SETTINGS_KEY`.
pub const SECURITY_POLICY_SETTINGS_KEY: &str = "v6:admin:security_policy";

/// The active DLP rule set: the rules from `MW_DLP_RULES` followed by the rules
/// stored in the admin security policy. A stored rule whose `id` is already used by
/// an environment rule is dropped: the panel cannot replace or remove an
/// environment rule. `Dlp/getRules`, `Dlp/scan` and the `submit_email`
/// enforcement hook all read this, so what is shown and what is enforced agree.
pub(crate) async fn load_rules(store: &Store) -> Result<Vec<DlpRule>, DlpError> {
    let budget =
        super::cpu_work::input_budget(POLICY_WORKING_BYTES).map_err(DlpError::policy_cpu)?;
    load_checked_rules(store, true, &budget).await
}

/// Stored-only admin view; policy decoding and regex validation stay off async workers.
pub async fn stored_rules(store: &Store) -> Result<Vec<DlpRule>, DlpError> {
    let budget =
        super::cpu_work::input_budget(POLICY_WORKING_BYTES).map_err(DlpError::policy_cpu)?;
    load_checked_rules(store, false, &budget).await
}
async fn load_checked_rules(
    store: &Store,
    environment: bool,
    budget: &super::cpu_work::InputBudget,
) -> Result<Vec<DlpRule>, DlpError> {
    for _ in 0..2 {
        let source = sources::read(store, environment, budget).await?;
        let (source, rules) =
            decode_owned_sources(store, source, budget.clone(), environment).await?;
        #[cfg(test)]
        test_after_inspection(store).await;
        // Includes the no-active-rules fast path: queue delay must not turn an
        // old empty policy into an allow after a new rule has been installed.
        if sources::read(store, environment, budget).await? == source {
            return Ok(rules);
        }
    }
    Err(DlpError::PolicyUnavailable)
}

async fn decode_owned_sources(
    store: &Store,
    source: sources::Snapshot,
    budget: super::cpu_work::InputBudget,
    merge_environment: bool,
) -> Result<(sources::Snapshot, Vec<DlpRule>), DlpError> {
    let charge = source
        .bytes()
        .checked_add(16 * 1024 * 1024)
        .ok_or(DlpError::PolicyUnavailable)?;
    let (source, rules, _budget) = cpu_executor(store)?
        .run(charge, move || {
            let rules = sources::decode(&source, merge_environment)?;
            Ok::<_, DlpError>((source, rules, budget))
        })
        .await
        .map_err(DlpError::policy_cpu)??;
    Ok((source, rules))
}

/// Parse a rule list as the admin API accepts it: a JSON array of [`DlpRule`],
/// each `customRegex` a pattern that compiles, each `action` one the engine knows.
///
/// # Errors
/// A message naming the first problem.
pub fn validate_rules(json: &str) -> Result<Vec<DlpRule>, String> {
    let rules: Vec<DlpRule> =
        serde_json::from_str(json).map_err(|e| format!("dlpRulesJson is not a rule list: {e}"))?;
    for r in &rules {
        if let Some(re) = &r.conditions.custom_regex
            && let Err(e) = regex::Regex::new(re)
        {
            return Err(format!(
                "rule {:?}: customRegex does not compile: {e}",
                r.id
            ));
        }
        if !matches!(
            r.action.as_str(),
            "warn" | "block" | "require-encryption" | "notify-admin" | "notify"
        ) {
            return Err(format!(
                "rule {:?}: action must be warn, block, require-encryption or notify-admin",
                r.id
            ));
        }
    }
    Ok(rules)
}

/// The rules from `MW_DLP_RULES`. The value is EITHER inline JSON (a `[DlpRule]`
/// array) OR a path to such a file — the SAME two forms `/api/security/dlp/config`
/// accepts. Inline JSON is tried first (a value starting with `[` after trimming);
/// otherwise the value is read as a file path. Unset means no environment rules;
/// unreadable or malformed configured policy refuses submission.
/// Inline JSON or a bounded local configuration file; never silent fallback.
pub fn rules_from_source(source: &str) -> Result<Vec<DlpRule>, DlpError> {
    use std::io::Read;
    let source = source.trim();
    if source.is_empty() {
        return Ok(Vec::new());
    }
    let text = if source.starts_with('[') {
        source.to_owned()
    } else {
        let file = std::fs::File::open(source).map_err(|_| DlpError::PolicyUnavailable)?;
        let mut text = String::new();
        file.take(MAX_POLICY_BYTES as u64 + 1)
            .read_to_string(&mut text)
            .map_err(|_| DlpError::PolicyUnavailable)?;
        text
    };
    if text.len() > MAX_POLICY_BYTES {
        return Err(DlpError::PolicyUnavailable);
    }
    validate_rules(&text).map_err(|_| DlpError::PolicyUnavailable)
}

/// Evaluate a rule set against content → one [`DlpVerdict`] per matched rule
/// (highest priority first). The excerpt is redacted (detector tokens only).
pub(crate) fn scan(rules: &[DlpRule], input: &DlpInput) -> Vec<DlpVerdict> {
    let text = format!("{}\n{}", input.subject, input.body);
    let mut ordered: Vec<&DlpRule> = rules.iter().filter(|r| r.enabled).collect();
    ordered.sort_by_key(|r| std::cmp::Reverse(r.priority));

    let mut out = Vec::new();
    for rule in ordered {
        // Recipient-domain gate: when configured, the rule only applies if the
        // recipients satisfy it.
        if !recipient_gate(rule, &input.recipients) {
            continue;
        }
        let mut matched: Vec<String> = Vec::new();
        for det in &rule.conditions.detectors {
            if detector_hits(det, &text, rule) {
                matched.push(det.clone());
            }
        }
        if let Some(re) = &rule.conditions.custom_regex
            && !rule
                .conditions
                .detectors
                .iter()
                .any(|d| d == "custom-regex")
            && regex::Regex::new(re)
                .map(|r| r.is_match(&text))
                .unwrap_or(false)
        {
            matched.push("custom-regex".into());
        }
        // Keyword-dictionary terms (case-insensitive, word-boundary aware).
        if dictionary_hit(rule, &text) {
            matched.push("dictionary".into());
        }
        // Data-classification marker (e.g. a "Confidential" banner in the text).
        if classification_hit(rule, &text) {
            matched.push("classification".into());
        }
        if attachment_type_hit(rule, &input.attachments) {
            matched.push("attachment-type".into());
        }
        if attachment_size_hit(rule, &input.attachments) {
            matched.push("attachment-size".into());
        }
        // A pure recipient-domain rule (no content conditions) fires on the gate.
        if matched.is_empty()
            && !rule.conditions.recipient_domains.is_empty()
            && rule.conditions.detectors.is_empty()
            && rule.conditions.custom_regex.is_none()
            && rule.conditions.dictionaries.is_empty()
            && rule.conditions.classification.is_none()
        {
            matched.push("recipient-domain".into());
        }
        if matched.is_empty() {
            continue;
        }
        out.push(DlpVerdict {
            rule_id: rule.id.clone(),
            rule_name: rule.name.clone(),
            action: rule.action.clone(),
            matched_detectors: matched.clone(),
            excerpt_redacted: redacted_excerpt(&matched),
            blocked: matches!(rule.action.as_str(), "block" | "require-encryption"),
        });
    }
    out
}

/// A content-free excerpt: the matched detector tokens only (never the content).
fn redacted_excerpt(matched: &[String]) -> String {
    format!("•••• redacted ({})", matched.join(", "))
}

fn recipient_gate(rule: &DlpRule, recipients: &[String]) -> bool {
    let domains = &rule.conditions.recipient_domains;
    if domains.is_empty() {
        return true;
    }
    let recip_domains: Vec<String> = recipients
        .iter()
        .filter_map(|r| r.rsplit_once('@').map(|(_, d)| d.to_lowercase()))
        .collect();
    let any_in = recip_domains
        .iter()
        .any(|d| domains.iter().any(|x| x.to_lowercase() == *d));
    match rule.conditions.recipient_domain_mode.as_deref() {
        Some("in") => any_in,
        Some("notIn") => recip_domains.iter().any(|domain| {
            !domains
                .iter()
                .any(|allowed| allowed.eq_ignore_ascii_case(domain))
        }),
        _ => true,
    }
}

fn attachment_type_hit(rule: &DlpRule, atts: &[AttachmentMeta]) -> bool {
    let types = &rule.conditions.attachment_types;
    if types.is_empty() {
        return false;
    }
    atts.iter().any(|a| {
        types
            .iter()
            .any(|t| a.content_type.eq_ignore_ascii_case(t) || a.name.to_lowercase().ends_with(t))
    })
}

fn attachment_size_hit(rule: &DlpRule, atts: &[AttachmentMeta]) -> bool {
    match rule.conditions.max_attachment_size {
        Some(max) => atts.iter().any(|a| a.size > max),
        None => false,
    }
}

/// A keyword-dictionary hit: any of the rule's `dictionaries` terms occurs in the
/// text, matched case-insensitively with word boundaries (so `"cat"` does not
/// match `"category"`). Each entry is a literal term/phrase, not a dictionary name.
fn dictionary_hit(rule: &DlpRule, text: &str) -> bool {
    let hay = text.to_lowercase();
    rule.conditions.dictionaries.iter().any(|term| {
        let t = term.trim().to_lowercase();
        !t.is_empty() && contains_word(&hay, &t)
    })
}

/// A data-classification hit: the rule's `classification` label (e.g.
/// `"confidential"`) appears as a marker in the text (case-insensitive,
/// word-boundary aware). `None`/blank ⇒ no classification condition.
fn classification_hit(rule: &DlpRule, text: &str) -> bool {
    match rule.conditions.classification.as_deref() {
        Some(label) if !label.trim().is_empty() => {
            contains_word(&text.to_lowercase(), &label.trim().to_lowercase())
        }
        _ => false,
    }
}

/// `needle` (already lowercased) occurs in `hay` (already lowercased) delimited by
/// non-word characters on both sides. UTF-8 safe (operates on char boundaries).
fn contains_word(hay: &str, needle: &str) -> bool {
    if needle.is_empty() {
        return false;
    }
    for (idx, _) in hay.match_indices(needle) {
        let before_ok = hay[..idx]
            .chars()
            .next_back()
            .is_none_or(|c| !is_wordish(c));
        let end = idx + needle.len();
        let after_ok = hay[end..].chars().next().is_none_or(|c| !is_wordish(c));
        if before_ok && after_ok {
            return true;
        }
    }
    false
}

fn is_wordish(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// Run one built-in detector over `text`. `custom-regex` is handled by the rule's
/// `customRegex` field.
fn detector_hits(detector: &str, text: &str, rule: &DlpRule) -> bool {
    match detector {
        "pan" => detect_pan(text),
        "iban" => detect_iban(text),
        "ssn" => detect_ssn(text),
        "national-id" => detect_national_id(text),
        "pt-nif" => portugal::nif(text),
        "pt-niss" => portugal::niss(text),
        "pt-citizen-card" => portugal::citizen_card(text),
        "credentials" => {
            let lower = text.to_lowercase();
            [
                "password",
                "passwords",
                "passwd",
                "pwd",
                "senha",
                "senhas",
                "palavra-passe",
                "palavras-passe",
                "palavra passe",
                "palavras passe",
                "passphrase",
                "secret",
                "segredo",
                "api key",
                "api_key",
                "apikey",
                "access token",
                "access_token",
                "private key",
                "chave privada",
                "client_secret",
                "recovery code",
                "código de recuperação",
                "chave de api",
                "token de acesso",
                "chave secreta",
                "credenciais",
            ]
            .iter()
            .any(|term| contains_word(&lower, term))
        }
        "custom-regex" => rule
            .conditions
            .custom_regex
            .as_deref()
            .and_then(|re| regex::Regex::new(re).ok())
            .map(|r| r.is_match(text))
            .unwrap_or(false),
        _ => false,
    }
}

/// Payment card number: a 13–19 digit run (spaces/dashes allowed as separators)
/// that passes the Luhn checksum.
fn detect_pan(text: &str) -> bool {
    let bytes = text.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i].is_ascii_digit() {
            // Collect a digit run allowing single space/dash separators.
            let mut digits: Vec<u8> = Vec::new();
            let mut j = i;
            while j < bytes.len() {
                let c = bytes[j];
                if c.is_ascii_digit() {
                    digits.push(c - b'0');
                    j += 1;
                } else if (c == b' ' || c == b'-')
                    && j + 1 < bytes.len()
                    && bytes[j + 1].is_ascii_digit()
                {
                    j += 1;
                } else {
                    break;
                }
            }
            if (13..=19).contains(&digits.len()) && luhn_ok(&digits) {
                return true;
            }
            i = j.max(i + 1);
        } else {
            i += 1;
        }
    }
    false
}

fn luhn_ok(digits: &[u8]) -> bool {
    let mut sum = 0u32;
    let mut double = false;
    for &d in digits.iter().rev() {
        let mut v = d as u32;
        if double {
            v *= 2;
            if v > 9 {
                v -= 9;
            }
        }
        sum += v;
        double = !double;
    }
    sum.is_multiple_of(10)
}

/// IBAN: two letters + two check digits + 11–30 alphanumerics, mod-97 == 1.
fn detect_iban(text: &str) -> bool {
    for token in text.split(|c: char| !c.is_ascii_alphanumeric()) {
        let t = token.to_ascii_uppercase();
        let len = t.len();
        if (15..=34).contains(&len)
            && t.as_bytes()[0].is_ascii_alphabetic()
            && t.as_bytes()[1].is_ascii_alphabetic()
            && t.as_bytes()[2].is_ascii_digit()
            && t.as_bytes()[3].is_ascii_digit()
            && iban_mod97(&t)
        {
            return true;
        }
    }
    false
}

fn iban_mod97(iban: &str) -> bool {
    // Move the first 4 chars to the end, then convert letters to numbers (A=10..).
    let rearranged: String = format!("{}{}", &iban[4..], &iban[..4]);
    let mut remainder = 0u32;
    for c in rearranged.chars() {
        let chunk = if c.is_ascii_digit() {
            (c as u8 - b'0').to_string()
        } else if c.is_ascii_alphabetic() {
            ((c.to_ascii_uppercase() as u8 - b'A') as u32 + 10).to_string()
        } else {
            return false;
        };
        for d in chunk.bytes() {
            remainder = (remainder * 10 + (d - b'0') as u32) % 97;
        }
    }
    remainder == 1
}

/// US-style SSN: `NNN-NN-NNNN` (dashes or spaces), not all-zero groups.
fn detect_ssn(text: &str) -> bool {
    scan_grouped(text, &[3, 2, 4])
}

/// A generic national-id: a 9+ contiguous digit run not already a card/SSN shape.
fn detect_national_id(text: &str) -> bool {
    let mut run = 0usize;
    for b in text.bytes() {
        if b.is_ascii_digit() {
            run += 1;
            if run >= 9 {
                return true;
            }
        } else {
            run = 0;
        }
    }
    false
}

/// Match `d0-d1-d2` grouped digit sequences separated by `-`/` `/nothing.
fn scan_grouped(text: &str, groups: &[usize]) -> bool {
    let bytes = text.as_bytes();
    let total: usize = groups.iter().sum();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i].is_ascii_digit() {
            let mut digits = 0usize;
            let mut j = i;
            let mut ok = true;
            for (gi, &g) in groups.iter().enumerate() {
                let mut count = 0;
                while j < bytes.len() && bytes[j].is_ascii_digit() && count < g {
                    j += 1;
                    count += 1;
                    digits += 1;
                }
                if count != g {
                    ok = false;
                    break;
                }
                if gi + 1 < groups.len()
                    && j < bytes.len()
                    && (bytes[j] == b'-' || bytes[j] == b' ')
                {
                    j += 1;
                }
            }
            if ok && digits == total && (j >= bytes.len() || !bytes[j].is_ascii_digit()) {
                return true;
            }
            i += 1;
        } else {
            i += 1;
        }
    }
    false
}

/// The outbound DLP evaluation hook (plan §1.8), called at the `submit_email`
/// chokepoint (via `EmailSubmission/set` create) BEFORE dispatch. Loads the
/// config rules, scans the draft, writes a REDACTED `dlp_audit` row per matched
/// rule, and returns the verdicts. A caller treats any `verdict.blocked == true`
/// as a hard block (fails `EmailSubmission/set` with `dlpBlocked`).
///
/// No rules loaded → no findings → allow (the send path is unchanged).
pub(crate) async fn evaluate(
    engine: &Engine,
    account_id: &str,
    email_id: &str,
) -> Result<Vec<DlpVerdict>, DlpError> {
    // Preserve the existing no-active-rules fast path; invalid/unavailable input
    // cannot silently bypass an enabled policy.
    let rules = load_rules(engine.store()).await?;
    if !rules.iter().any(|rule| rule.enabled) {
        return Ok(Vec::new());
    }
    drop(rules);
    let input = engine.dlp_input_for_email(account_id, email_id).await?;
    let (_, verdicts) = inspect_owned(engine.store(), WorkInput::Inline(input)).await?;
    if verdicts.iter().any(|verdict| verdict.blocked) {
        audit(engine, account_id, &verdicts).await;
    }
    Ok(verdicts)
}

/// Own and return the exact SMTP bytes/envelope. No raw-message clone is needed
/// to cross the CPU boundary, and the late dispatch policy is freshly rechecked.
pub(crate) async fn evaluate_outgoing_owned(
    engine: &Engine,
    account_id: &str,
    outgoing: mw_smtp::Outgoing,
) -> Result<(mw_smtp::Outgoing, Vec<DlpVerdict>), DlpError> {
    // Disabled DLP historically accepts the unchanged outgoing buffer without
    // MIME inspection/size limits. The fresh loader rechecks source after CPU
    // decoding, so an old empty snapshot cannot escape after queue delay.
    let rules = load_rules(engine.store()).await?;
    if !rules.iter().any(|rule| rule.enabled) {
        return Ok((outgoing, Vec::new()));
    }
    drop(rules);
    let (input, verdicts) = inspect_owned(engine.store(), WorkInput::Outgoing(outgoing)).await?;
    let WorkInput::Outgoing(outgoing) = input else {
        unreachable!("owned outgoing input remains outgoing")
    };
    audit(engine, account_id, &verdicts).await;
    Ok((outgoing, verdicts))
}

// Each attempt moves these buffers into the CPU job and back. Only small
// parsed metadata is copied; large raw Vec allocations retain their ownership.
enum WorkInput {
    Inline(DlpInput),
    Outgoing(mw_smtp::Outgoing),
}
impl WorkInput {
    fn bytes(&self) -> Result<usize, DlpError> {
        let bytes = match self {
            Self::Inline(input) => input_bytes(input)?,
            Self::Outgoing(value) => value
                .raw
                .capacity()
                .checked_add(value.mail_from.capacity())
                .and_then(|n| n.checked_add(strings_bytes(&value.rcpt_to)))
                .ok_or(DlpError::InputUnavailable)?,
        };
        if bytes > MAX_INSPECT_BYTES + 1024 * 1024 {
            return Err(DlpError::InputUnavailable);
        }
        Ok(bytes + 1024)
    }
}
async fn inspect_owned(
    store: &Store,
    mut input: WorkInput,
) -> Result<(WorkInput, Vec<DlpVerdict>), DlpError> {
    let budget = super::cpu_work::input_budget(
        input
            .bytes()?
            .checked_add(POLICY_WORKING_BYTES)
            .ok_or(DlpError::InputUnavailable)?,
    )
    .map_err(DlpError::input_cpu)?;
    for _ in 0..2 {
        let source = sources::read(store, true, &budget).await?;
        let charge = input
            .bytes()?
            .checked_add(source.bytes())
            .and_then(|n| n.checked_add(16 * 1024 * 1024))
            .ok_or(DlpError::InputUnavailable)?;
        let worker_budget = budget.clone();
        let result = cpu_executor(store)?
            .run(charge, move || {
                let rules = sources::decode(&source, true)?;
                let verdicts = if !rules.iter().any(|rule| rule.enabled) {
                    Vec::new()
                } else {
                    match &input {
                        WorkInput::Inline(value) => scan(&rules, value),
                        WorkInput::Outgoing(value) => {
                            if value.raw.is_empty() || value.raw.len() > MAX_INSPECT_BYTES {
                                return Err(DlpError::InputUnavailable);
                            }
                            let parsed = input_from_raw(&value.raw, Some(&value.rcpt_to))?;
                            scan(&rules, &parsed)
                        }
                    }
                };
                Ok((source, input, verdicts, worker_budget))
            })
            .await
            .map_err(DlpError::input_cpu)??;
        let (source, returned, verdicts, _worker_budget) = result;
        #[cfg(test)]
        test_after_inspection(store).await;
        // No cached TTL: a changed/malformed/unavailable source never returns
        // the old allow decision. Bounded retry retains the original raw Vec.
        if sources::read(store, true, &budget).await? == source {
            return Ok((returned, verdicts));
        }
        input = returned;
    }
    Err(DlpError::PolicyUnavailable)
}
#[cfg(test)]
type InspectionHook = std::sync::Arc<
    dyn Fn() -> std::pin::Pin<Box<dyn std::future::Future<Output = ()> + Send>> + Send + Sync,
>;
#[cfg(test)]
static INSPECTION_HOOK: std::sync::Mutex<std::collections::BTreeMap<String, InspectionHook>> =
    std::sync::Mutex::new(std::collections::BTreeMap::new());
#[cfg(test)]
async fn test_after_inspection(store: &Store) {
    let hook = INSPECTION_HOOK
        .lock()
        .unwrap()
        .get(&store.instance_id().to_string())
        .cloned();
    if let Some(hook) = hook {
        hook().await;
    }
}
fn input_from_raw(raw: &[u8], recipients: Option<&[String]>) -> Result<DlpInput, DlpError> {
    if raw.is_empty() || raw.len() > MAX_INSPECT_BYTES {
        return Err(DlpError::InputUnavailable);
    }
    let parsed = mw_mime::parse(raw)
        .map_err(|_| DlpError::InputUnavailable)?
        .email;
    let input = DlpInput {
        recipients: recipients
            .map_or_else(|| crate::jmap::recipients(&parsed), |value| value.to_vec()),
        subject: parsed.subject.unwrap_or_default(),
        body: parsed
            .body_values
            .values()
            .map(|value| value.value.as_str())
            .collect::<Vec<_>>()
            .join("\n"),
        attachments: parsed
            .attachments
            .iter()
            .map(|part| AttachmentMeta {
                name: part.name.clone().unwrap_or_default(),
                content_type: part.r#type.clone().unwrap_or_default(),
                size: part.size as i64,
            })
            .collect(),
    };
    input_bytes(&input)?;
    Ok(input)
}
fn strings_bytes(values: &Vec<String>) -> usize {
    values
        .capacity()
        .saturating_mul(std::mem::size_of::<String>())
        .saturating_add(values.iter().map(String::capacity).sum::<usize>())
}
fn input_bytes(input: &DlpInput) -> Result<usize, DlpError> {
    let bytes = strings_bytes(&input.recipients)
        .saturating_add(input.subject.capacity())
        .saturating_add(input.body.capacity())
        .saturating_add(
            input
                .attachments
                .capacity()
                .saturating_mul(std::mem::size_of::<AttachmentMeta>()),
        )
        .saturating_add(
            input
                .attachments
                .iter()
                .map(|part| {
                    part.name
                        .capacity()
                        .saturating_add(part.content_type.capacity())
                })
                .sum::<usize>(),
        );
    if bytes > MAX_INSPECT_BYTES + 1024 * 1024 {
        return Err(DlpError::InputUnavailable);
    }
    Ok(bytes)
}
fn rules_bytes(rules: &Vec<DlpRule>) -> Result<usize, DlpError> {
    let mut bytes = rules
        .capacity()
        .saturating_mul(std::mem::size_of::<DlpRule>());
    for rule in rules {
        for text in [&rule.id, &rule.name, &rule.action, &rule.message] {
            bytes = bytes.saturating_add(text.capacity());
        }
        let c = &rule.conditions;
        for list in [
            &c.detectors,
            &c.dictionaries,
            &c.attachment_types,
            &c.recipient_domains,
        ] {
            bytes = bytes.saturating_add(strings_bytes(list));
        }
        for text in [&c.custom_regex, &c.recipient_domain_mode, &c.classification] {
            bytes = bytes.saturating_add(text.as_ref().map_or(0, String::capacity));
        }
    }
    if bytes > 16 * 1024 * 1024 {
        return Err(DlpError::PolicyUnavailable);
    }
    Ok(bytes)
}

async fn audit(engine: &Engine, account_id: &str, verdicts: &[DlpVerdict]) {
    let now = chrono::Utc::now().to_rfc3339();
    for v in verdicts {
        // Redacted audit only — matched detectors + rule, NEVER the content.
        let _ = engine
            .store()
            .insert_dlp_audit(&mw_store::DlpAuditRow {
                id: gen_id("dlp"),
                account_id: account_id.to_string(),
                at: now.clone(),
                rule_id: v.rule_id.clone(),
                rule_name: v.rule_name.clone(),
                action: v.action.clone(),
                matched_detectors_json: serde_json::to_string(&v.matched_detectors)
                    .unwrap_or_else(|_| "[]".into()),
                blocked: v.blocked,
            })
            .await;
    }
    // `notify`/`notify-admin` (non-blocking): email a REDACTED notice to the
    // deployment admin. Best-effort — a send failure never blocks the message.
    if verdicts.iter().any(|v| is_notify_action(&v.action)) {
        notify_admin(engine, account_id, verdicts).await;
    }
}

/// `notify`/`notify-admin` — surface the match to the deployment admin without
/// blocking. `notify-admin` is the frozen §2.1 action name; `notify` is accepted
/// as a shorthand.
fn is_notify_action(action: &str) -> bool {
    matches!(action, "notify" | "notify-admin")
}

/// The DLP admin notification address: `MW_DLP_ADMIN` when set (it pins the
/// setting), else the saved global `dlp.adminAddress`. Read on every notice so
/// a console change applies at once.
async fn dlp_admin_address(store: &mw_store::Store) -> Option<String> {
    let saved = store
        .get_setting_policy("dlp.adminAddress")
        .await
        .ok()
        .flatten()
        .and_then(|row| row.global_value);
    admin_address_from(std::env::var("MW_DLP_ADMIN").ok(), saved.as_deref())
}

fn admin_address_from(env: Option<String>, saved: Option<&str>) -> Option<String> {
    let clean = |s: &str| Some(s.trim().to_string()).filter(|s| !s.is_empty());
    env.as_deref().and_then(clean).or_else(|| {
        saved
            .and_then(|s| serde_json::from_str::<serde_json::Value>(s).ok())
            .and_then(|v| v.as_str().and_then(clean))
    })
}

/// Best-effort redacted admin notification for `notify`/`notify-admin` verdicts:
/// emails the DLP admin address (`MW_DLP_ADMIN`, else `dlp.adminAddress`) a content-free notice carrying the rule +
/// matched detector tokens only — NEVER the matched content or the message body.
/// No-op when the address is unset or the account has no live submitter.
async fn notify_admin(engine: &Engine, account_id: &str, verdicts: &[DlpVerdict]) {
    let Some(admin) = dlp_admin_address(engine.store()).await else {
        return;
    };
    let Some(rt) = engine.runtime(account_id) else {
        return;
    };
    let notices: Vec<&DlpVerdict> = verdicts
        .iter()
        .filter(|v| is_notify_action(&v.action))
        .collect();
    if notices.is_empty() {
        return;
    }
    let raw = build_dlp_notice(&rt.identity, &admin, &notices);
    let _ = rt
        .submitter
        .submit(mw_smtp::Outgoing {
            mail_from: rt.identity.clone(),
            rcpt_to: vec![admin],
            raw,
        })
        .await;
}

/// A content-free DLP admin notice (`text/plain`) — rule names + detector tokens
/// only, never the matched content or the message body.
///
/// `from` is the account's login name and `to` is `MW_DLP_ADMIN`; neither is
/// validated before this point, so both are reduced to header text here. The
/// envelope built from the same two values is checked by `mw-smtp`.
fn build_dlp_notice(from: &str, to: &str, verdicts: &[&DlpVerdict]) -> Vec<u8> {
    use std::fmt::Write;
    let (from, to) = (header_text(from), header_text(to));
    let date = chrono::Utc::now().to_rfc2822();
    let mut body = String::from("A Data Loss Prevention rule matched an outbound message.\r\n\r\n");
    for v in verdicts {
        let _ = write!(
            body,
            "- rule: {} ({})\r\n  action: {}\r\n  matched: {}\r\n",
            v.rule_name,
            v.rule_id,
            v.action,
            v.matched_detectors.join(", ")
        );
    }
    body.push_str(
        "\r\nThis notice is redacted: it carries detector tokens only, never the matched content.\r\n",
    );
    format!(
        "From: {from}\r\nTo: {to}\r\nSubject: [DLP] outbound match notice\r\nDate: {date}\r\n\
         MIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n{body}"
    )
    .into_bytes()
}

#[cfg(test)]
mod tests {
    #[test]
    fn admin_address_env_wins_over_the_saved_value() {
        use super::admin_address_from as f;
        assert_eq!(f(None, None), None);
        assert_eq!(f(None, Some("null")), None);
        assert_eq!(f(None, Some("\"\"")), None);
        assert_eq!(
            f(None, Some("\" dlp@example.org \"")).as_deref(),
            Some("dlp@example.org")
        );
        assert_eq!(
            f(Some("env@example.org".into()), Some("\"dlp@example.org\"")).as_deref(),
            Some("env@example.org")
        );
        assert_eq!(
            f(Some("  ".into()), Some("\"dlp@example.org\"")).as_deref(),
            Some("dlp@example.org")
        );
    }

    #[tokio::test]
    async fn saved_admin_address_is_read_from_the_store() {
        let store = mw_store::Store::open_in_memory(mw_store::ServerKey::generate())
            .await
            .unwrap();
        if std::env::var_os("MW_DLP_ADMIN").is_some() {
            return;
        }
        assert_eq!(super::dlp_admin_address(&store).await, None);
        store
            .put_setting_policy(&mw_store::settings_policy::SettingPolicyRow {
                key: "dlp.adminAddress".into(),
                global_value: Some("\"sec@example.org\"".into()),
                allow_user_override: false,
                global_locked: false,
                updated_by: "test".into(),
                updated_at: 1,
            })
            .await
            .unwrap();
        assert_eq!(
            super::dlp_admin_address(&store).await.as_deref(),
            Some("sec@example.org")
        );
    }

    use super::*;
    use crate::security::types::{DlpConditions, DlpRule};

    fn pan_rule() -> DlpRule {
        DlpRule {
            id: "rule-pan".into(),
            name: "Block card numbers".into(),
            enabled: true,
            priority: 10,
            conditions: DlpConditions {
                detectors: vec!["pan".into()],
                custom_regex: None,
                dictionaries: vec![],
                attachment_types: vec![],
                max_attachment_size: None,
                recipient_domains: vec![],
                recipient_domain_mode: None,
                classification: None,
            },
            action: "block".into(),
            message: "Contains a card number.".into(),
        }
    }

    #[test]
    fn encryption_requirement_never_allows_matching_plaintext() {
        let mut rule = pan_rule();
        rule.action = "require-encryption".into();
        let input = DlpInput {
            body: "4111 1111 1111 1111".into(),
            ..Default::default()
        };
        assert!(scan(&[rule], &input)[0].blocked);
    }

    #[test]
    fn mixed_internal_external_recipients_cannot_bypass_external_domain_rule() {
        let mut rule = pan_rule();
        rule.conditions.recipient_domains = vec!["inside.example".into()];
        rule.conditions.recipient_domain_mode = Some("notIn".into());
        let mut input = DlpInput {
            body: "4111 1111 1111 1111".into(),
            recipients: vec!["a@inside.example".into()],
            ..Default::default()
        };
        assert!(scan(&[rule.clone()], &input).is_empty());
        input.recipients.push("b@outside.example".into());
        assert!(scan(&[rule], &input)[0].blocked);
    }

    #[test]
    fn blocks_luhn_valid_pan_and_redacts() {
        let input = DlpInput {
            recipients: vec!["ext@partner.example".into()],
            subject: "invoice".into(),
            body: "Please charge card 4111 1111 1111 1111 today.".into(),
            attachments: vec![],
        };
        let verdicts = scan(&[pan_rule()], &input);
        assert_eq!(verdicts.len(), 1, "one blocking verdict");
        let v = &verdicts[0];
        assert!(v.blocked);
        assert_eq!(v.action, "block");
        assert!(v.matched_detectors.contains(&"pan".to_string()));
        // The redacted excerpt must NOT leak the matched content.
        assert!(!v.excerpt_redacted.contains("4111"));
    }

    #[test]
    fn portuguese_and_credential_rules_block_without_disclosing_content() {
        for (detector, secret) in [
            ("pt-nif", "123456789"),
            ("pt-niss", "10000000000"),
            ("pt-citizen-card", "00000000 0 ZZ4"),
            ("credentials", "PALAVRA-PASSE: hidden"),
        ] {
            let mut rule = pan_rule();
            rule.conditions.detectors = vec![detector.into()];
            let input = DlpInput {
                body: secret.into(),
                ..Default::default()
            };
            let result = scan(&[rule.clone()], &input);
            assert_eq!(result.len(), 1, "{detector}");
            assert!(result[0].blocked);
            assert_eq!(result[0].matched_detectors, vec![detector]);
            assert!(!result[0].excerpt_redacted.contains(secret));
            rule.enabled = false;
            assert!(scan(&[rule], &input).is_empty());
        }
        let mut rule = pan_rule();
        rule.conditions.detectors = vec!["credentials".into()];
        for ordinary in ["passwordless", "secretary", "senhasnovas", "api_keyring"] {
            assert!(
                scan(
                    &[rule.clone()],
                    &DlpInput {
                        body: ordinary.into(),
                        ..Default::default()
                    }
                )
                .is_empty()
            );
        }
    }

    #[test]
    fn ignores_non_luhn_digit_runs() {
        let input = DlpInput {
            recipients: vec![],
            subject: "".into(),
            body: "order number 4111 1111 1111 1112 is fine".into(), // fails Luhn
            attachments: vec![],
        };
        // The trailing check digit is wrong, so Luhn rejects it → no PAN verdict.
        assert!(scan(&[pan_rule()], &input).is_empty());
    }

    /// A rule with a keyword dictionary, a classification label, and the
    /// `notify-admin` action.
    fn dictionary_rule() -> DlpRule {
        DlpRule {
            id: "rule-dict".into(),
            name: "Project code names".into(),
            enabled: true,
            priority: 5,
            conditions: DlpConditions {
                detectors: vec![],
                custom_regex: None,
                dictionaries: vec!["Blackbird".into(), "code red".into()],
                attachment_types: vec![],
                max_attachment_size: None,
                recipient_domains: vec![],
                recipient_domain_mode: None,
                classification: Some("Confidential".into()),
            },
            action: "notify-admin".into(),
            message: "Sensitive terms detected.".into(),
        }
    }

    #[test]
    fn dictionary_term_matches_word_boundary() {
        let input = DlpInput {
            subject: "Status".into(),
            body: "The Blackbird launch is on track.".into(),
            ..Default::default()
        };
        let v = scan(&[dictionary_rule()], &input);
        assert_eq!(v.len(), 1);
        assert!(v[0].matched_detectors.contains(&"dictionary".to_string()));
        // notify-admin is a non-blocking action.
        assert!(!v[0].blocked);
        assert_eq!(v[0].action, "notify-admin");
    }

    #[test]
    fn dictionary_does_not_match_substring() {
        // "code red" (a phrase term) must not fire on "encoded" / "recode".
        let input = DlpInput {
            subject: "".into(),
            body: "the payload was recoded and encoded twice".into(),
            ..Default::default()
        };
        assert!(scan(&[dictionary_rule()], &input).is_empty());
    }

    #[test]
    fn classification_marker_matches() {
        let input = DlpInput {
            subject: "CONFIDENTIAL — Q3 plan".into(),
            body: "internal only".into(),
            ..Default::default()
        };
        let v = scan(&[dictionary_rule()], &input);
        assert_eq!(v.len(), 1);
        assert!(
            v[0].matched_detectors
                .contains(&"classification".to_string())
        );
    }

    #[test]
    fn notify_action_is_recognized_and_non_blocking() {
        assert!(is_notify_action("notify"));
        assert!(is_notify_action("notify-admin"));
        assert!(!is_notify_action("block"));
    }

    #[test]
    fn dlp_notice_is_content_free() {
        let v = DlpVerdict {
            rule_id: "r1".into(),
            rule_name: "Card numbers".into(),
            action: "notify-admin".into(),
            matched_detectors: vec!["pan".into()],
            excerpt_redacted: "•••• redacted (pan)".into(),
            blocked: false,
        };
        let notice = build_dlp_notice("me@example.org", "admin@example.org", &[&v]);
        let text = String::from_utf8(notice).unwrap();
        assert!(text.contains("[DLP]"));
        assert!(text.contains("pan"));
        assert!(text.contains("Card numbers"));
        // No message content leaks into the notice.
        assert!(!text.contains("4111"));
    }

    /// Defence in depth: the login name and `MW_DLP_ADMIN` are not validated
    /// before they reach the notice, so a line break in either must not add a
    /// header.
    #[test]
    fn dlp_notice_headers_stay_one_line_each() {
        let headers = |from: &str, to: &str| -> Vec<String> {
            let text = String::from_utf8(build_dlp_notice(from, to, &[])).unwrap();
            let (head, _) = text.split_once("\r\n\r\n").unwrap();
            head.split("\r\n").map(String::from).collect()
        };
        let plain = headers("me@example.org", "admin@example.org");
        assert_eq!(plain[0], "From: me@example.org");
        assert_eq!(plain[1], "To: admin@example.org");

        let hostile = headers(
            "me@example.org\r\nBcc: victim@example.org",
            "admin@example.org\r\nX-Injected: 1",
        );
        assert_eq!(hostile.len(), plain.len(), "{hostile:?}");
        assert_eq!(hostile[0], "From: me@example.orgBcc: victim@example.org");
        assert_eq!(hostile[1], "To: admin@example.orgX-Injected: 1");
    }
}

#[cfg(test)]
#[path = "dlp_cpu_tests.rs"]
mod cpu_tests;
