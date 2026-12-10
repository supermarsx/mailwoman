//! Submit messages whose MIME recipients faithfully represent the SMTP envelope.

use std::{collections::HashSet, num::NonZeroU32, sync::Arc};

use async_trait::async_trait;
use base64::{Engine as _, engine::general_purpose::URL_SAFE_NO_PAD};
use mw_activesync::{
    compose::{SendMail, decode_success_response},
    options::{Capabilities, Profile},
    query::{Command, ProtocolVersion},
};
use mw_engine::{
    account::{DSN_NOT_OFFERED, MailSubmitter},
    backend::{EngineError, Result},
};
use mw_smtp::{Outgoing, SubmissionResult, SubmitOptions};
use sha2::{Digest, Sha256};

use crate::active_sync_upstream::{Client, Error as UpstreamError};

const VERSION: ProtocolVersion = ProtocolVersion::V16_1;
const MAX_HEADER_BYTES: usize = 64 * 1024;
const MAX_HEADER_LINE_BYTES: usize = 998;

pub(crate) struct ActiveSyncSubmitter {
    client: Arc<Client>,
    primary_address: String,
    policy_key: Option<NonZeroU32>,
}

impl ActiveSyncSubmitter {
    pub(crate) fn new(
        client: Arc<Client>,
        primary_address: String,
        policy_key: Option<NonZeroU32>,
        capabilities: &Capabilities,
    ) -> Result<Self> {
        capabilities
            .negotiate(&[Profile {
                version: VERSION,
                required_commands: &[Command::SendMail],
            }])
            .ok_or_else(|| unsupported("the server must advertise ActiveSync 16.1 SendMail"))?;
        Ok(Self {
            client,
            primary_address: canonical_mailbox(&primary_address)?,
            policy_key,
        })
    }
}

#[async_trait]
impl MailSubmitter for ActiveSyncSubmitter {
    async fn submit(&self, msg: Outgoing) -> Result<SubmissionResult> {
        self.submit_with(msg, SubmitOptions::default()).await
    }

    async fn submit_with(&self, msg: Outgoing, opts: SubmitOptions) -> Result<SubmissionResult> {
        validate_options(&opts)?;
        let (body, accepted) = prepare(msg, &self.primary_address)?;
        let response = self
            .client
            .command(Command::SendMail, self.policy_key, &body)
            .await
            .map_err(command_error)?;
        match decode_success_response(VERSION, &response) {
            Ok(None) => Ok(SubmissionResult {
                accepted,
                rejected: Vec::new(),
            }),
            Ok(Some(status)) => Err(submission_status_error(status)),
            Err(error) => Err(EngineError::SubmissionUncertain(error.to_string())),
        }
    }
}

fn validate_options(opts: &SubmitOptions) -> Result<()> {
    if opts.dsn.is_some() {
        return Err(EngineError::Unsupported(DSN_NOT_OFFERED.into()));
    }
    if opts.require_tls || opts.use_chunking {
        return Err(unsupported("SMTP REQUIRETLS and CHUNKING are unavailable"));
    }
    Ok(())
}

fn prepare(msg: Outgoing, primary_address: &str) -> Result<(Vec<u8>, Vec<String>)> {
    let oversized = || unsupported("message exceeds the ActiveSync SendMail transport limit");
    if msg.raw.len() >= mw_egress::MAX_IMAGE_BYTES {
        return Err(oversized());
    }
    msg.validate()
        .map_err(|_| unsupported("invalid SMTP envelope"))?;
    let headers = submission_headers(&msg.raw)?;
    let from = mailbox_list(headers.from.as_deref().unwrap_or_default())?;
    let envelope_from = canonical_mailbox(&msg.mail_from)?;
    if from.as_slice() != [envelope_from.as_str()] {
        return Err(unsupported("From and the envelope sender must match"));
    }
    if let Some(sender) = headers.sender
        && mailbox_list(&sender)?.as_slice() != [primary_address]
    {
        return Err(unsupported("Sender must match the primary address"));
    }
    if headers.bcc.is_some_and(|bcc| !bcc.trim().is_empty()) {
        return Err(unsupported("Bcc delivery is unavailable"));
    }

    let mut recipients = mailbox_list(headers.to.as_deref().unwrap_or_default())?;
    recipients.extend(mailbox_list(headers.cc.as_deref().unwrap_or_default())?);
    let recipients: HashSet<_> = recipients.into_iter().collect();
    let envelope: HashSet<_> = msg
        .rcpt_to
        .iter()
        .map(|recipient| canonical_mailbox(recipient))
        .collect::<Result<_>>()?;
    if recipients.is_empty() || recipients != envelope {
        // The engine strips Bcc before calling the submitter. The remaining
        // envelope may contain Bcc or an explicit override. We cannot tell
        // which addresses should be added, removed, or exposed in MIME.
        return Err(unsupported(
            "To and Cc must exactly match the envelope recipients",
        ));
    }
    let mut digest = Sha256::new();
    digest.update(b"mailwoman/activesync/send/v1");
    digest.update(&msg.raw);
    let client_id = URL_SAFE_NO_PAD.encode(&digest.finalize()[..24]);
    let body = SendMail::Compose {
        client_id,
        account_id: None,
        template_id: None,
        save_in_sent_items: true,
        mime: msg.raw,
    }
    .encode(VERSION)
    .map_err(|_| unsupported("message exceeds the ActiveSync SendMail encoding limits"))?;
    if body.len() > mw_egress::MAX_IMAGE_BYTES {
        return Err(oversized());
    }
    Ok((body, msg.rcpt_to))
}

#[derive(Default)]
struct SubmissionHeaders {
    from: Option<String>,
    sender: Option<String>,
    to: Option<String>,
    cc: Option<String>,
    bcc: Option<String>,
}

fn submission_headers(raw: &[u8]) -> Result<SubmissionHeaders> {
    let malformed = || unsupported("invalid or oversized RFC 5322 header");
    let raw = &raw[..raw.len().min(MAX_HEADER_BYTES)];
    let boundary = raw
        .windows(4)
        .position(|bytes| bytes == b"\r\n\r\n")
        .ok_or_else(malformed)?;
    let raw = std::str::from_utf8(&raw[..boundary]).map_err(|_| malformed())?;
    let mut headers = SubmissionHeaders::default();
    let mut field: Option<&mut Option<String>> = None;
    let mut seen_header = false;
    for line in raw.split("\r\n") {
        if line.len() > MAX_HEADER_LINE_BYTES
            || line
                .chars()
                .any(|ch| ch != '\t' && (ch.is_control() || matches!(ch, '\u{2028}' | '\u{2029}')))
        {
            return Err(malformed());
        }
        if line.starts_with([' ', '\t']) {
            if !seen_header {
                return Err(malformed());
            }
            if let Some(value) = field.as_deref_mut().and_then(Option::as_mut) {
                value.push(' ');
                value.push_str(line.trim_start_matches([' ', '\t']));
            }
            continue;
        }
        let (name, value) = line.split_once(':').ok_or_else(malformed)?;
        if name.is_empty() || !name.bytes().all(|byte| byte.is_ascii_graphic()) {
            return Err(malformed());
        }
        seen_header = true;
        field = match name.to_ascii_lowercase().as_str() {
            "from" => Some(&mut headers.from),
            "sender" => Some(&mut headers.sender),
            "to" => Some(&mut headers.to),
            "cc" => Some(&mut headers.cc),
            "bcc" => Some(&mut headers.bcc),
            "return-path" | "apparently-to" => {
                return Err(unsupported("routing header overrides are unavailable"));
            }
            key if key.starts_with("resent-") => {
                return Err(unsupported("Resent headers are unavailable"));
            }
            _ => None,
        };
        if let Some(slot) = field.as_deref_mut() {
            if slot.is_some() {
                return Err(malformed());
            }
            *slot = Some(value.to_owned());
        }
    }
    Ok(headers)
}

fn mailbox_list(value: &str) -> Result<Vec<String>> {
    let value = value.trim_matches([' ', '\t']);
    if value.is_empty() {
        return Ok(Vec::new());
    }
    let mut addresses = Vec::new();
    let mut start = 0;
    let mut quoted = false;
    let mut escaped = false;
    for (index, ch) in value.char_indices() {
        if escaped {
            escaped = false;
            continue;
        }
        match ch {
            '\\' if quoted => escaped = true,
            '"' => quoted = !quoted,
            ',' if !quoted => {
                addresses.push(header_mailbox(&value[start..index])?);
                start = index + 1;
            }
            _ => {}
        }
    }
    if quoted || escaped {
        return Err(unsupported("invalid or ambiguous address header"));
    }
    addresses.push(header_mailbox(&value[start..])?);
    Ok(addresses)
}

fn header_mailbox(value: &str) -> Result<String> {
    let value = value.trim_matches([' ', '\t']);
    let Some(address) = value.strip_suffix('>') else {
        return canonical_mailbox(value);
    };
    let (display, address) = address
        .rsplit_once('<')
        .ok_or_else(|| unsupported("invalid or ambiguous address header"))?;
    let mut quoted = false;
    let mut escaped = false;
    for ch in display.chars() {
        if escaped {
            escaped = false;
        } else if quoted && ch == '\\' {
            escaped = true;
        } else if ch == '"' {
            quoted = !quoted;
        } else if !quoted
            && matches!(
                ch,
                '(' | ')' | '<' | '>' | '@' | ':' | ';' | '\\' | '[' | ']'
            )
        {
            return Err(unsupported("invalid or ambiguous address header"));
        }
    }
    if quoted || escaped {
        return Err(unsupported("invalid or ambiguous address header"));
    }
    canonical_mailbox(address)
}

fn canonical_mailbox(value: &str) -> Result<String> {
    let invalid = || unsupported("only unambiguous ASCII SMTP mailboxes are supported");
    let (local, domain) = value.rsplit_once('@').ok_or_else(invalid)?;
    if !value.is_ascii() || local.starts_with('"') || domain.starts_with('[') {
        return Err(invalid());
    }
    mw_smtp::validate_mailbox(value).map_err(|_| invalid())?;
    Ok(format!("{local}@{}", domain.to_ascii_lowercase()))
}

fn unsupported(reason: &str) -> EngineError {
    EngineError::Unsupported(format!("ActiveSync SendMail: {reason}"))
}

fn command_error(error: UpstreamError) -> EngineError {
    match error {
        UpstreamError::Credentials | UpstreamError::Http(401) => {
            EngineError::Auth(error.to_string())
        }
        UpstreamError::Http(300..=399 | 400 | 403..=405 | 413 | 415 | 451)
        | UpstreamError::Configuration
        | UpstreamError::Unsupported
        | UpstreamError::UnsupportedPolicy => unsupported(&error.to_string()),
        UpstreamError::Status(status) => submission_status_error(status),
        // Egress errors can occur after writing the request. A malformed or
        // oversized response likewise cannot prove Exchange refused delivery.
        _ => EngineError::SubmissionUncertain(error.to_string()),
    }
}

fn submission_status_error(status: u16) -> EngineError {
    let reason = format!("Exchange returned status {status}");
    match status {
        101..=105 | 113 | 115..=117 | 119 => unsupported(&reason),
        // Status 118 can indicate a duplicate ClientId or Message-ID and does
        // not identify which message was previously delivered.
        _ => EngineError::SubmissionUncertain(reason),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn message(headers: &str, recipients: &[&str]) -> Outgoing {
        Outgoing {
            mail_from: "me@example.test".into(),
            rcpt_to: recipients
                .iter()
                .map(|recipient| (*recipient).into())
                .collect(),
            raw: format!("From: Me <me@EXAMPLE.test>\r\n{headers}\r\n\r\nHello\r\n").into_bytes(),
        }
    }

    #[test]
    fn active_sync_send_preserves_mime_and_builds_stable_client_id() {
        let msg = message(
            "To: \"A, B\" <A@example.test>,\r\n\t C <c@example.test>\r\nCc: d@example.test",
            &["d@EXAMPLE.test", "A@example.test", "c@example.test"],
        );
        let raw = msg.raw.clone();
        let (body, recipients) = prepare(msg.clone(), "me@example.test").unwrap();
        let (retry, _) = prepare(msg.clone(), "me@example.test").unwrap();
        assert_eq!(recipients, msg.rcpt_to);
        assert_eq!(body, retry);
        let SendMail::Compose {
            client_id,
            account_id,
            template_id,
            save_in_sent_items,
            mime,
        } = SendMail::decode(VERSION, &body).unwrap()
        else {
            panic!("expected ComposeMail");
        };
        assert!(!client_id.is_empty() && client_id.len() <= 40);
        assert!(account_id.is_none() && template_id.is_none() && save_in_sent_items);
        assert_eq!(mime, raw);
    }

    #[test]
    fn active_sync_passes_an_alias_to_upstream_with_a_matching_envelope() {
        let msg = Outgoing {
            mail_from: "alias@example.test".into(),
            rcpt_to: vec!["user@example.test".into()],
            raw: b"From: Alias <alias@example.test>\r\nTo: user@example.test\r\n\r\nHello\r\n"
                .to_vec(),
        };
        let raw = msg.raw.clone();
        let (body, _) = prepare(msg, "me@example.test").unwrap();
        let SendMail::Compose { mime, .. } = SendMail::decode(VERSION, &body).unwrap() else {
            panic!("expected ComposeMail");
        };
        assert_eq!(mime, raw);
    }

    #[test]
    fn active_sync_send_rejects_an_oversized_request_before_dispatch() {
        let mut msg = message("To: user@example.test", &["user@example.test"]);
        msg.raw.resize(mw_egress::MAX_IMAGE_BYTES - 1, b'a');
        assert!(matches!(
            prepare(msg.clone(), "me@example.test"),
            Err(EngineError::Unsupported(_))
        ));
        msg.raw.push(b'a');
        assert!(matches!(
            prepare(msg, "me@example.test"),
            Err(EngineError::Unsupported(reason)) if reason.contains("transport limit")
        ));
    }

    #[test]
    fn active_sync_send_rejects_envelope_and_blind_recipient_mismatches() {
        for (headers, recipients) in [
            ("To: user@example.test", vec!["another@example.test"]),
            ("To: user@example.test", vec!["USER@example.test"]),
            (
                "To: user@example.test",
                vec!["user@example.test", "blind@example.test"],
            ),
            (
                "To: user@example.test\r\nBcc: blind@example.test",
                vec!["user@example.test"],
            ),
            (
                "To: user@example.test\r\nResent-Bcc: blind@example.test",
                vec!["user@example.test"],
            ),
        ] {
            assert!(matches!(
                prepare(message(headers, &recipients), "me@example.test"),
                Err(EngineError::Unsupported(_))
            ));
        }
        let mut msg = message("To: user@example.test", &["user@example.test"]);
        msg.mail_from = "alias@example.test".into();
        assert!(prepare(msg, "me@example.test").is_err());
    }

    #[test]
    fn active_sync_send_rejects_ambiguous_headers() {
        for headers in [
            "To: user@example.test\r\ntO: user@example.test",
            "To: user@example.test\r\nSender: alias@example.test",
            "To: user@example.test\r\nReturn-Path: <alias@example.test>",
            "To: user@example.test\nBcc: blind@example.test",
            "To: user@example.test\r\nBcc : blind@example.test",
            "To: \"open <user@example.test>",
            "To: user@example.test, ",
            "To: group: user@example.test;",
            "To: user@example.test (comment)",
        ] {
            assert!(prepare(message(headers, &["user@example.test"]), "me@example.test").is_err());
        }
    }

    #[test]
    fn active_sync_send_rejects_smtp_options_and_handles_uncertain_results() {
        assert!(validate_options(&SubmitOptions::default()).is_ok());
        for opts in [
            SubmitOptions {
                dsn: Some(mw_smtp::Dsn::default()),
                ..Default::default()
            },
            SubmitOptions {
                require_tls: true,
                ..Default::default()
            },
            SubmitOptions {
                use_chunking: true,
                ..Default::default()
            },
        ] {
            assert!(matches!(
                validate_options(&opts),
                Err(EngineError::Unsupported(_))
            ));
        }
        for error in [
            UpstreamError::Egress,
            UpstreamError::Protocol,
            UpstreamError::TooLarge,
            UpstreamError::Http(500),
        ] {
            assert!(matches!(
                command_error(error),
                EngineError::SubmissionUncertain(_)
            ));
        }
        assert!(matches!(
            command_error(UpstreamError::Http(401)),
            EngineError::Auth(_)
        ));
        assert!(matches!(
            submission_status_error(118),
            EngineError::SubmissionUncertain(_)
        ));
        assert!(matches!(
            submission_status_error(119),
            EngineError::Unsupported(_)
        ));
    }
}
