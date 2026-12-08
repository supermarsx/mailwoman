//! The tagged command engine: unique tags, response demux, literal / SASL
//! continuation handling, and the streaming `imap-proto` read loop.
//!
//! One [`Connection`] owns a single [`ImapStream`] and a read buffer. Responses
//! are parsed incrementally: bytes are accumulated until `imap_proto` reports a
//! complete response, so literals (`{n}`) and multi-line responses are framed
//! by the parser rather than by hand.

use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use bytes::{Buf, BytesMut};
use imap_proto::{MailboxDatum, RequestId, Response, ResponseCode, Status, StatusAttribute};
use std::fmt::Write as _;
use tokio::io::{AsyncReadExt, AsyncWriteExt};

use crate::error::{ImapError, ImapResult};
use crate::sasl::SaslClient;
use crate::transport::{ImapStream, TlsMode};

/// A fully-owned parsed response (no borrow into the read buffer).
pub type OwnedResponse = Response<'static>;

/// Outcome of a tagged command: any untagged responses plus the tagged result.
#[derive(Debug)]
pub struct Tagged {
    pub untagged: Vec<OwnedResponse>,
    pub status: Status,
    pub code: Option<ResponseCode<'static>>,
    pub information: Option<String>,
}

impl Tagged {
    /// Map a non-OK tagged completion onto the appropriate [`ImapError`].
    ///
    /// `OK` returns `self`; `NO`/`BAD`/`BYE` become errors carrying the server
    /// text so `mw-engine` sees a meaningful message.
    pub fn ok(self) -> ImapResult<Self> {
        match self.status {
            Status::Ok | Status::PreAuth => Ok(self),
            Status::No => Err(ImapError::No(self.information.unwrap_or_default())),
            Status::Bad => Err(ImapError::Bad(self.information.unwrap_or_default())),
            Status::Bye => Err(ImapError::Bye(self.information.unwrap_or_default())),
        }
    }
}

enum ParseStep {
    Done(usize, OwnedResponse),
    Incomplete,
    Bad(String),
}

/// Classify one parse attempt without leaking any borrow of `buf`.
fn try_parse(buf: &[u8]) -> ParseStep {
    if buf.is_empty() {
        return ParseStep::Incomplete;
    }
    match imap_proto::Response::from_bytes(buf) {
        Ok((remaining, resp)) => {
            let consumed = buf.len() - remaining.len();
            ParseStep::Done(consumed, resp.into_owned())
        }
        Err(nom::Err::Incomplete(_)) => ParseStep::Incomplete,
        Err(nom::Err::Error(e)) | Err(nom::Err::Failure(e)) => {
            let near = &e.input[..e.input.len().min(48)];
            ParseStep::Bad(format!(
                "unparseable response near {:?}",
                String::from_utf8_lossy(near)
            ))
        }
    }
}

/// Respell every quoted string carrying 8-bit bytes in the first response of
/// `buf` as a literal (`{n}` CRLF, then the unescaped bytes). Returns whether
/// anything changed.
///
/// RFC 9051 §4.3 and RFC 6855 §3 let a server that has UTF-8 enabled send raw
/// UTF-8 inside a quoted string (Dovecot: `* LIST () "/" "Корзина"`), but
/// `imap-proto` 0.16 accepts only 7-bit text in a quoted string, while a literal
/// may hold any bytes. Both forms mean the same string, so the parsed response
/// is unchanged. Only the first response is touched (up to its first CRLF
/// outside a literal): later bytes may still be read line by line. Existing
/// literals are skipped by their length, so message bodies are never
/// rewritten. A quote that is not closed before CR/LF is free text, not a
/// quoted string, and is left as it is.
pub(crate) fn literalize_8bit_quoted(buf: &mut BytesMut) -> bool {
    let mut changed = false;
    let mut pos = 0usize;
    while pos < buf.len() {
        match buf[pos] {
            b'\r' if buf.get(pos + 1) == Some(&b'\n') => break,
            b'{' => match literal_header(&buf[pos..]) {
                Some((header_len, n)) => pos = pos.saturating_add(header_len).saturating_add(n),
                None => pos += 1,
            },
            b'"' => {
                let mut i = pos + 1;
                let mut content = Vec::new();
                let mut eight_bit = false;
                let mut closed = None;
                while i < buf.len() {
                    match buf[i] {
                        b'"' => {
                            closed = Some(i);
                            break;
                        }
                        b'\r' | b'\n' => break,
                        b'\\' if i + 1 < buf.len() && matches!(buf[i + 1], b'"' | b'\\') => {
                            content.push(buf[i + 1]);
                            i += 2;
                        }
                        b => {
                            eight_bit |= b >= 0x80;
                            content.push(b);
                            i += 1;
                        }
                    }
                }
                let Some(close) = closed else {
                    // Unclosed: free text up to CRLF, or not all here yet.
                    pos = i;
                    continue;
                };
                if !eight_bit {
                    pos = close + 1;
                    continue;
                }
                let tail = buf.split_off(close + 1);
                buf.truncate(pos);
                let header = format!("{{{}}}\r\n", content.len());
                buf.extend_from_slice(header.as_bytes());
                buf.extend_from_slice(&content);
                buf.extend_from_slice(&tail);
                pos += header.len() + content.len();
                changed = true;
            }
            _ => pos += 1,
        }
    }
    changed
}

/// `{n}` or `{n+}` then CRLF at the start of `bytes`: (header length, n).
fn literal_header(bytes: &[u8]) -> Option<(usize, usize)> {
    let close = bytes.iter().take(24).position(|&b| b == b'}')?;
    let inner = &bytes[1..close];
    let digits = inner.strip_suffix(b"+").unwrap_or(inner);
    if digits.is_empty() || !digits.iter().all(u8::is_ascii_digit) {
        return None;
    }
    if bytes.get(close + 1..close + 3) != Some(b"\r\n") {
        return None;
    }
    let n = std::str::from_utf8(digits).ok()?.parse().ok()?;
    Some((close + 3, n))
}

/// A single IMAP connection with its command tag counter and read buffer.
pub struct Connection {
    stream: Option<ImapStream>,
    buf: BytesMut,
    tag_seq: u32,
    host: String,
    tls_options: mw_net::TlsOptions,
    /// t63: the bound of the exchange in progress (mw_net timeouts). Each
    /// command write starts a new one; the greeting has its own; IDLE waits
    /// clear it (the caller races them against its keepalive).
    deadline: Option<mw_net::ReadDeadline>,
}

/// The next command may reuse the socket only after this command's matching tag.
/// A caller can cancel while either the write or the read is suspended.
struct PendingCommand<'a> {
    connection: &'a mut Connection,
    acknowledged: bool,
}

impl Drop for PendingCommand<'_> {
    fn drop(&mut self) {
        if !self.acknowledged {
            self.connection.close();
        }
    }
}

impl Connection {
    /// Dial `host:port` with the given TLS mode and read the server greeting.
    ///
    /// Returns the connection and the greeting's untagged response so the caller
    /// can harvest any pre-auth `[CAPABILITY ...]` advertisement.
    pub async fn connect(
        host: &str,
        port: u16,
        mode: TlsMode,
    ) -> ImapResult<(Self, OwnedResponse)> {
        Self::connect_via(None, host, port, mode).await
    }

    /// Like [`connect`](Self::connect), with the stream opened by `dialer`
    /// (`None` = direct TCP).
    pub async fn connect_via(
        dialer: Option<&dyn mw_net::Dialer>,
        host: &str,
        port: u16,
        mode: TlsMode,
    ) -> ImapResult<(Self, OwnedResponse)> {
        Self::connect_via_with_tls(dialer, host, port, mode, &mw_net::TlsOptions::default()).await
    }

    pub async fn connect_via_with_tls(
        dialer: Option<&dyn mw_net::Dialer>,
        host: &str,
        port: u16,
        mode: TlsMode,
        options: &mw_net::TlsOptions,
    ) -> ImapResult<(Self, OwnedResponse)> {
        // The dial has its own connect bound; the TLS handshake (implicit
        // TLS) shares the greeting bound.
        let timeouts = mw_net::upstream_timeouts();
        let stream = tokio::time::timeout(
            timeouts.connect + timeouts.greeting,
            ImapStream::connect_via_with_tls(dialer, host, port, mode, options),
        )
        .await
        .map_err(|_| {
            ImapError::Io(std::io::Error::new(
                std::io::ErrorKind::TimedOut,
                "upstream TLS handshake timed out",
            ))
        })??;
        let mut conn = Connection {
            stream: Some(stream),
            buf: BytesMut::with_capacity(8 * 1024),
            tag_seq: 0,
            host: host.to_string(),
            tls_options: options.clone(),
            deadline: Some(mw_net::ReadDeadline::greeting()),
        };
        let greeting = conn.read_response().await?;
        match &greeting {
            Response::Data {
                status: Status::Ok | Status::PreAuth,
                ..
            } => Ok((conn, greeting)),
            Response::Data {
                status: Status::Bye,
                information,
                ..
            } => Err(ImapError::Bye(
                information
                    .as_deref()
                    .unwrap_or("server refused connection")
                    .to_string(),
            )),
            other => Err(ImapError::Protocol(format!(
                "unexpected greeting: {other:?}"
            ))),
        }
    }

    /// Whether the transport is currently TLS-encrypted.
    pub fn is_encrypted(&self) -> bool {
        self.stream.as_ref().is_some_and(ImapStream::is_encrypted)
    }

    /// A failed transport or malformed response is never reused for commands.
    pub(crate) fn is_closed(&self) -> bool {
        self.stream.is_none()
    }

    pub(crate) fn close(&mut self) {
        self.stream = None;
    }

    fn next_tag(&mut self) -> String {
        self.tag_seq = self.tag_seq.wrapping_add(1);
        format!("A{:04}", self.tag_seq)
    }

    async fn write_all(&mut self, bytes: &[u8]) -> ImapResult<()> {
        let stream = self.stream.as_mut().ok_or(ImapError::Eof)?;
        // A client write starts a new exchange, bounded from here (t63).
        self.deadline = Some(mw_net::ReadDeadline::response());
        let limit = mw_net::upstream_timeouts().read;
        let result = mw_net::within(limit, "write", async {
            stream.write_all(bytes).await?;
            stream.flush().await
        })
        .await;
        if let Err(error) = result {
            self.stream = None;
            return Err(error.into());
        }
        Ok(())
    }

    /// Read exactly one complete response, growing the buffer as needed.
    pub async fn read_response(&mut self) -> ImapResult<OwnedResponse> {
        loop {
            match try_parse(&self.buf) {
                ParseStep::Done(consumed, resp) => {
                    self.buf.advance(consumed);
                    if matches!(
                        &resp,
                        Response::Data {
                            status: Status::Bye,
                            ..
                        } | Response::Done {
                            status: Status::Bye,
                            ..
                        }
                    ) {
                        self.stream = None;
                    }
                    return Ok(resp);
                }
                ParseStep::Bad(msg) => {
                    // A UTF-8 session (IMAP4rev2 / UTF8=ACCEPT) may quote raw
                    // 8-bit text, which `imap-proto` only takes as a literal.
                    // Respell those strings and parse again; anything else is
                    // a protocol error.
                    if literalize_8bit_quoted(&mut self.buf) {
                        continue;
                    }
                    self.stream = None;
                    return Err(ImapError::Protocol(msg));
                }
                ParseStep::Incomplete => {
                    if literalize_8bit_quoted(&mut self.buf) {
                        continue;
                    }
                }
            }
            // t63: one response (a whole message literal included) is
            // bounded by the upstream message limit plus 64 KiB of framing.
            if self.buf.len() as u64
                > mw_net::upstream_timeouts()
                    .max_message
                    .saturating_add(64 * 1024)
            {
                self.stream = None;
                self.buf.clear();
                return Err(ImapError::Protocol(
                    mw_engine::backend::MESSAGE_TOO_LARGE.into(),
                ));
            }
            let stream = self.stream.as_mut().ok_or(ImapError::Eof)?;
            let read = match &mut self.deadline {
                Some(deadline) => deadline.read(stream.read_buf(&mut self.buf)).await,
                None => stream.read_buf(&mut self.buf).await,
            };
            match read {
                Ok(0) => {
                    self.stream = None;
                    return Err(ImapError::Eof);
                }
                Ok(_) => {}
                Err(error) => {
                    self.stream = None;
                    return Err(error.into());
                }
            }
        }
    }

    /// Send a tagged command and collect responses until its tagged completion.
    pub async fn execute(&mut self, command: &str) -> ImapResult<Tagged> {
        let tag = self.next_tag();
        tracing::trace!(target: "mw_imap::wire", tag = %tag, "C: {command}");
        let mut pending = PendingCommand {
            connection: self,
            acknowledged: false,
        };
        pending
            .connection
            .write_all(format!("{tag} {command}\r\n").as_bytes())
            .await?;
        let response = pending.connection.collect_until_tagged(&tag).await?;
        pending.acknowledged = true;
        Ok(response)
    }

    /// These read-only commands are independent (RFC 3501 §5.5). Each STATUS
    /// response names its mailbox; the command tags can complete in any order.
    pub(crate) async fn status_batch(
        &mut self,
        mailboxes: &[&str],
        items: &str,
    ) -> ImapResult<Vec<(String, Vec<StatusAttribute>)>> {
        let mut wire = String::new();
        let mut tags = Vec::with_capacity(mailboxes.len());
        for (index, mailbox) in mailboxes.iter().enumerate() {
            if mailbox.bytes().any(|b| matches!(b, 0 | b'\r' | b'\n')) {
                return Err(ImapError::Protocol(
                    "mailbox cannot be quoted for STATUS".into(),
                ));
            }
            let tag = self.next_tag();
            let mailbox = crate::session::quote(mailbox);
            tracing::trace!(target: "mw_imap::wire", tag = %tag, "C: STATUS {mailbox} ({items})");
            writeln!(wire, "{tag} STATUS {mailbox} ({items})\r").expect("write to string");
            tags.push((tag, index));
        }
        let mut pending = PendingCommand {
            connection: self,
            acknowledged: false,
        };
        pending.connection.write_all(wire.as_bytes()).await?;
        let mut results = Vec::new();
        let mut rejected: Option<(usize, ImapError)> = None;
        while !tags.is_empty() {
            match pending.connection.read_response().await? {
                Response::Done {
                    tag: RequestId(tag),
                    status,
                    code,
                    information,
                } => {
                    let position = tags
                        .iter()
                        .position(|(outstanding, _)| *outstanding == tag)
                        .ok_or_else(|| {
                            ImapError::Protocol(format!("unexpected STATUS completion {tag}"))
                        })?;
                    let (_, index) = tags.swap_remove(position);
                    let reply = Tagged {
                        untagged: Vec::new(),
                        status,
                        code,
                        information: information.map(|s| s.into_owned()),
                    };
                    if let Err(error) = reply.ok()
                        && rejected.as_ref().is_none_or(|(prior, _)| index < *prior)
                    {
                        rejected = Some((index, error));
                    }
                }
                Response::MailboxData(MailboxDatum::Status { mailbox, status }) => {
                    results.push((mailbox.into_owned(), status));
                }
                Response::Data {
                    status: Status::Bye,
                    information,
                    ..
                } => {
                    return Err(ImapError::Bye(information.unwrap_or_default().into_owned()));
                }
                Response::Continue { .. } => {
                    return Err(ImapError::Protocol("unexpected STATUS continuation".into()));
                }
                _ => {}
            }
        }
        // Even after NO/BAD, consume every matching completion before reusing this socket.
        pending.acknowledged = true;
        match rejected {
            Some((_, error)) => Err(error),
            None => Ok(results),
        }
    }

    async fn collect_until_tagged(&mut self, tag: &str) -> ImapResult<Tagged> {
        let mut untagged = Vec::new();
        loop {
            let resp = self.read_response().await?;
            match resp {
                Response::Done {
                    tag: RequestId(t),
                    status,
                    code,
                    information,
                } => {
                    if t == tag {
                        return Ok(Tagged {
                            untagged,
                            status,
                            code,
                            information: information.map(|c| c.into_owned()),
                        });
                    }
                    return Err(ImapError::Protocol(format!(
                        "tag mismatch: expected {tag}, got {t}"
                    )));
                }
                Response::Continue { .. } => {
                    return Err(ImapError::Protocol(
                        "unexpected continuation for a non-literal command".into(),
                    ));
                }
                other => untagged.push(other),
            }
        }
    }

    /// Drive a SASL `AUTHENTICATE` exchange.
    ///
    /// `responses` are the base64 payloads to emit at each server continuation,
    /// in order (one for PLAIN/XOAUTH2, two for LOGIN). On an unexpected extra
    /// continuation (e.g. a Gmail XOAUTH2 error challenge) an empty line is sent
    /// to let the server finish with a tagged `NO`.
    pub async fn authenticate(
        &mut self,
        mechanism: &str,
        responses: &[String],
    ) -> ImapResult<Tagged> {
        let tag = self.next_tag();
        tracing::trace!(target: "mw_imap::wire", tag = %tag, "C: AUTHENTICATE {mechanism}");
        self.write_all(format!("{tag} AUTHENTICATE {mechanism}\r\n").as_bytes())
            .await?;

        let mut untagged = Vec::new();
        let mut idx = 0usize;
        loop {
            let resp = self.read_response().await?;
            match resp {
                Response::Continue { .. } => {
                    let payload = responses.get(idx).cloned().unwrap_or_default();
                    idx += 1;
                    self.write_all(format!("{payload}\r\n").as_bytes()).await?;
                }
                Response::Done {
                    tag: RequestId(t),
                    status,
                    code,
                    information,
                } => {
                    if t != tag {
                        return Err(ImapError::Protocol(format!(
                            "tag mismatch: expected {tag}, got {t}"
                        )));
                    }
                    return Ok(Tagged {
                        untagged,
                        status,
                        code,
                        information: information.map(|c| c.into_owned()),
                    });
                }
                other => untagged.push(other),
            }
        }
    }

    /// Drive an interactive SASL `AUTHENTICATE` exchange (SCRAM, …).
    ///
    /// One [`SaslClient::step`] per server continuation; the first step receives
    /// an empty challenge (the server's bare `+`), matching the no-`SASL-IR`
    /// choreography [`Self::authenticate`] uses. A `step` error aborts the
    /// exchange (`*`) and surfaces an [`ImapError::Auth`].
    pub async fn authenticate_sasl(
        &mut self,
        mechanism: &str,
        client: &mut (dyn SaslClient + Send),
    ) -> ImapResult<Tagged> {
        let tag = self.next_tag();
        tracing::trace!(target: "mw_imap::wire", tag = %tag, "C: AUTHENTICATE {mechanism}");
        self.write_all(format!("{tag} AUTHENTICATE {mechanism}\r\n").as_bytes())
            .await?;

        let mut untagged = Vec::new();
        loop {
            let resp = self.read_response().await?;
            match resp {
                Response::Continue { information, .. } => {
                    let challenge = match &information {
                        Some(text) => B64.decode(text.trim().as_bytes()).map_err(|e| {
                            ImapError::Protocol(format!("invalid base64 SASL challenge: {e}"))
                        })?,
                        None => Vec::new(),
                    };
                    match client.step(&challenge) {
                        Ok(response) => {
                            let encoded = B64.encode(&response);
                            self.write_all(format!("{encoded}\r\n").as_bytes()).await?;
                        }
                        Err(msg) => {
                            // Abort the exchange; drain to the tagged completion.
                            self.write_all(b"*\r\n").await?;
                            let _ = self.collect_until_tagged(&tag).await;
                            return Err(ImapError::Auth(msg));
                        }
                    }
                }
                Response::Done {
                    tag: RequestId(t),
                    status,
                    code,
                    information,
                } => {
                    if t != tag {
                        return Err(ImapError::Protocol(format!(
                            "tag mismatch: expected {tag}, got {t}"
                        )));
                    }
                    return Ok(Tagged {
                        untagged,
                        status,
                        code,
                        information: information.map(|c| c.into_owned()),
                    });
                }
                other => untagged.push(other),
            }
        }
    }

    /// The SCRAM `-PLUS` channel binding for the current transport, as
    /// `(cb-name, bytes)` where `cb-name` is the SASL channel-binding type name
    /// that goes into the gs2 header (`p=<cb-name>,,`).
    ///
    /// On **TLS 1.3** this is `tls-exporter` (RFC 9266): 32 bytes of exported
    /// keying material under the label `"EXPORTER-Channel-Binding"` with an
    /// empty context. On **TLS 1.2** it falls back to `tls-server-end-point`
    /// (RFC 5929) over the server's leaf certificate, whose digest tracks the
    /// certificate's own signature hash (SHA-256/384/512; selection lives in
    /// [`crate::sasl::tls_server_end_point`]). `None` on a plaintext transport,
    /// when the exporter is unavailable, or when the server presented no
    /// certificate.
    ///
    /// This selection matches Dovecot 2.4.x, which implements
    /// `tls-unique`/`tls-exporter` but not `tls-server-end-point`, so `-PLUS`
    /// login only completes when `tls-exporter` is offered on TLS 1.3.
    pub fn channel_binding(&self) -> Option<(&'static str, Vec<u8>)> {
        match self.stream.as_ref()? {
            ImapStream::Tls(tls) => {
                let (_, conn) = tls.get_ref();
                if conn.protocol_version() == Some(rustls::ProtocolVersion::TLSv1_3) {
                    // RFC 9266: label "EXPORTER-Channel-Binding", empty context,
                    // 32-byte output.
                    let material = conn
                        .export_keying_material([0u8; 32], b"EXPORTER-Channel-Binding", Some(&[]))
                        .ok()?;
                    return Some(("tls-exporter", material.to_vec()));
                }
                let leaf = conn.peer_certificates()?.first()?;
                Some((
                    "tls-server-end-point",
                    crate::sasl::tls_server_end_point(leaf.as_ref()),
                ))
            }
            ImapStream::Plain(_) => None,
        }
    }

    /// Execute a command whose untagged responses this crate parses by hand —
    /// used for `THREAD`, which `imap-proto` does not model. Returns the raw
    /// untagged lines (CRLF stripped); errors on a `NO`/`BAD`/`BYE` completion.
    ///
    /// Safe only for commands that never return synchronizing literals (true of
    /// `THREAD`): the reply is a sequence of CRLF-terminated lines.
    pub async fn execute_lines(&mut self, command: &str) -> ImapResult<Vec<String>> {
        self.execute_lines_with_tag(command)
            .await
            .map(|(_, lines)| lines)
    }

    /// Retain the request tag for extensions with response correlators.
    pub(crate) async fn execute_lines_with_tag(
        &mut self,
        command: &str,
    ) -> ImapResult<(String, Vec<String>)> {
        let tag = self.next_tag();
        tracing::trace!(target: "mw_imap::wire", tag = %tag, "C: {command}");
        self.write_all(format!("{tag} {command}\r\n").as_bytes())
            .await?;
        let completion = format!("{tag} ");
        let mut lines = Vec::new();
        loop {
            let line = self.read_line().await?;
            if let Some(rest) = line.strip_prefix(&completion) {
                let status = rest.split_whitespace().next().unwrap_or("");
                let info = rest[status.len()..].trim().to_string();
                return match status.to_ascii_uppercase().as_str() {
                    "OK" => Ok((tag, lines)),
                    "NO" => Err(ImapError::No(info)),
                    "BAD" => Err(ImapError::Bad(info)),
                    "BYE" => {
                        self.stream = None;
                        Err(ImapError::Bye(info))
                    }
                    _ => Err(ImapError::Protocol(format!(
                        "unexpected completion: {line}"
                    ))),
                };
            }
            if line.starts_with("* BYE") {
                self.stream = None;
                return Err(ImapError::Bye(line));
            }
            lines.push(line);
        }
    }

    /// Read one CRLF-terminated line (CRLF stripped), growing the buffer as
    /// needed. Used by [`Self::execute_lines`].
    async fn read_line(&mut self) -> ImapResult<String> {
        loop {
            if let Some(pos) = self.buf.windows(2).position(|w| w == b"\r\n") {
                let line = self.buf.split_to(pos);
                self.buf.advance(2); // consume the CRLF
                return Ok(String::from_utf8_lossy(&line).into_owned());
            }
            // t63: one response (a whole message literal included) is
            // bounded by the upstream message limit plus 64 KiB of framing.
            if self.buf.len() as u64
                > mw_net::upstream_timeouts()
                    .max_message
                    .saturating_add(64 * 1024)
            {
                self.stream = None;
                self.buf.clear();
                return Err(ImapError::Protocol(
                    mw_engine::backend::MESSAGE_TOO_LARGE.into(),
                ));
            }
            let stream = self.stream.as_mut().ok_or(ImapError::Eof)?;
            let read = match &mut self.deadline {
                Some(deadline) => deadline.read(stream.read_buf(&mut self.buf)).await,
                None => stream.read_buf(&mut self.buf).await,
            };
            match read {
                Ok(0) => {
                    self.stream = None;
                    return Err(ImapError::Eof);
                }
                Ok(_) => {}
                Err(error) => {
                    self.stream = None;
                    return Err(error.into());
                }
            }
        }
    }

    /// Send a command whose final argument is a synchronizing literal.
    ///
    /// `head` is everything up to (but not including) the `{n}` (e.g.
    /// `APPEND "Sent" (\Seen)`); `data` is the literal payload.
    pub async fn execute_with_literal(&mut self, head: &str, data: &[u8]) -> ImapResult<Tagged> {
        let tag = self.next_tag();
        tracing::trace!(target: "mw_imap::wire", tag = %tag, "C: {head} {{{}}}", data.len());
        let mut pending = PendingCommand {
            connection: self,
            acknowledged: false,
        };
        pending
            .connection
            .write_all(format!("{tag} {head} {{{}}}\r\n", data.len()).as_bytes())
            .await?;

        // Expect exactly one continuation, then stream the literal + CRLF.
        loop {
            let resp = pending.connection.read_response().await?;
            match resp {
                Response::Continue { .. } => break,
                Response::Done {
                    tag: RequestId(response_tag),
                    status,
                    information,
                    ..
                } if response_tag == tag => {
                    // Server rejected the literal outright (e.g. over quota).
                    pending.acknowledged = true;
                    return Tagged {
                        untagged: Vec::new(),
                        status,
                        code: None,
                        information: information.map(|c| c.into_owned()),
                    }
                    .ok();
                }
                Response::Done { .. } => {
                    return Err(ImapError::Protocol(
                        "unmatched literal command response".into(),
                    ));
                }
                Response::Data {
                    status: Status::Bye,
                    information,
                    ..
                } => {
                    return Err(ImapError::Bye(information.unwrap_or_default().into_owned()));
                }
                _ => {}
            }
        }
        pending.connection.write_all(data).await?;
        pending.connection.write_all(b"\r\n").await?;
        let response = pending.connection.collect_until_tagged(&tag).await?;
        pending.acknowledged = true;
        Ok(response)
    }

    /// Begin an `IDLE`; returns once the server confirms with a continuation.
    pub async fn idle_start(&mut self) -> ImapResult<String> {
        self.idle_start_with_updates().await.map(|(tag, _)| tag)
    }

    /// SELECT/IDLE transition responses are real changes, not disposable noise.
    pub async fn idle_start_with_updates(&mut self) -> ImapResult<(String, Vec<OwnedResponse>)> {
        let mut updates = Vec::new();
        let tag = self.next_tag();
        self.write_all(format!("{tag} IDLE\r\n").as_bytes()).await?;
        loop {
            match self.read_response().await? {
                Response::Continue { .. } => return Ok((tag, updates)),
                Response::Done {
                    status,
                    information,
                    ..
                } => {
                    // Server declined IDLE (shouldn't happen when advertised).
                    return Err(ImapError::No(format!(
                        "IDLE refused ({status:?}): {}",
                        information.unwrap_or_default()
                    )));
                }
                response => updates.push(response),
            }
        }
    }

    /// Read the next untagged response during an active IDLE (no timeout here;
    /// the caller races this against its stop signal / keepalive timer).
    pub async fn idle_next(&mut self) -> ImapResult<OwnedResponse> {
        self.deadline = None;
        self.read_response().await
    }

    /// End an `IDLE` by sending `DONE` and draining to the tagged completion.
    pub async fn idle_done(&mut self, tag: &str) -> ImapResult<Tagged> {
        self.write_all(b"DONE\r\n").await?;
        self.collect_until_tagged(tag).await
    }

    /// Perform the `STARTTLS` upgrade: issue the command, then wrap the socket.
    pub async fn starttls(&mut self) -> ImapResult<()> {
        self.execute("STARTTLS").await?.ok()?;
        let stream = self.stream.take().ok_or(ImapError::Eof)?;
        let host = self.host.clone();
        let limit = mw_net::upstream_timeouts().greeting;
        self.stream = Some(
            tokio::time::timeout(limit, stream.upgrade_with_tls(&host, &self.tls_options))
                .await
                .map_err(|_| {
                    ImapError::Io(std::io::Error::new(
                        std::io::ErrorKind::TimedOut,
                        "upstream TLS handshake timed out",
                    ))
                })??,
        );
        // Any buffered pre-TLS bytes would be a protocol violation; discard.
        self.buf.clear();
        Ok(())
    }
}

#[cfg(test)]
mod utf8_quoted_tests {
    use super::*;
    use imap_proto::{MailboxDatum, StatusAttribute};

    fn parse_one(raw: &[u8]) -> (OwnedResponse, BytesMut) {
        let mut buf = BytesMut::from(raw);
        loop {
            match try_parse(&buf) {
                ParseStep::Done(n, resp) => {
                    buf.advance(n);
                    return (resp, buf);
                }
                ParseStep::Bad(msg) => assert!(literalize_8bit_quoted(&mut buf), "{msg}"),
                ParseStep::Incomplete => assert!(literalize_8bit_quoted(&mut buf), "incomplete"),
            }
        }
    }

    fn list_name(resp: &OwnedResponse) -> String {
        match resp {
            Response::MailboxData(MailboxDatum::List { name, .. }) => name.to_string(),
            other => panic!("not a LIST: {other:?}"),
        }
    }

    #[test]
    fn raw_utf8_quoted_list_name_parses() {
        // Dovecot 2.4 with IMAP4rev2 enabled (t39-e7): this was a protocol
        // error, and the sign-in failed.
        let raw = "* LIST (\\UnMarked) \"/\" \"Корзина\"\r\n";
        assert!(matches!(try_parse(raw.as_bytes()), ParseStep::Bad(_)));
        let (resp, rest) = parse_one(raw.as_bytes());
        assert_eq!(list_name(&resp), "Корзина");
        assert!(rest.is_empty());
    }

    #[test]
    fn utf8_quoted_with_escapes_keeps_the_text() {
        let (resp, _) = parse_one("* LIST () \"/\" \"Entwürfe \\\"neu\\\" \\\\ x\"\r\n".as_bytes());
        assert_eq!(list_name(&resp), "Entwürfe \"neu\" \\ x");
    }

    #[test]
    fn literal_ascii_and_modified_utf7_forms_are_unchanged() {
        let mut ascii = BytesMut::from(&b"* LIST () \"/\" \"Entw&APw-rfe\"\r\n"[..]);
        assert!(!literalize_8bit_quoted(&mut ascii));
        let (resp, _) = parse_one(b"* LIST () \"/\" \"Entw&APw-rfe\"\r\n");
        assert_eq!(list_name(&resp), "Entw&APw-rfe");
        let (resp, _) = parse_one("* LIST () \"/\" {9}\r\nEntwürfe\r\n".as_bytes());
        assert_eq!(list_name(&resp), "Entwürfe");
        // A literal's bytes (a body with quotes and 8-bit text) are never respelt.
        let mut body = BytesMut::from("* 1 FETCH (BODY[] {12}\r\n\"é\" quoted)\r\n".as_bytes());
        assert!(!literalize_8bit_quoted(&mut body));
    }

    #[test]
    fn status_with_a_raw_utf8_name_parses() {
        let (resp, _) = parse_one("* STATUS \"Корзина\" (MESSAGES 3 UNSEEN 1)\r\n".as_bytes());
        match resp {
            Response::MailboxData(MailboxDatum::Status { mailbox, status }) => {
                assert_eq!(mailbox, "Корзина");
                assert!(status.contains(&StatusAttribute::Messages(3)));
            }
            other => panic!("{other:?}"),
        }
    }

    #[test]
    fn only_the_first_response_is_respelt() {
        let raw = "* LIST () \"/\" \"Корзина\"\r\n* LIST () \"/\" \"Entwürfe\"\r\n";
        let mut buf = BytesMut::from(raw.as_bytes());
        assert!(literalize_8bit_quoted(&mut buf));
        let text = String::from_utf8(buf.to_vec()).unwrap();
        assert!(
            text.starts_with("* LIST () \"/\" {14}\r\nКорзина\r\n"),
            "{text}"
        );
        assert!(
            text.ends_with("\r\n* LIST () \"/\" \"Entwürfe\"\r\n"),
            "{text}"
        );
    }

    #[test]
    fn a_split_response_parses_once_complete() {
        let raw = "* LIST () \"/\" \"Корзина\"\r\n".as_bytes();
        let mut buf = BytesMut::from(&raw[..18]);
        // Unclosed quote so far: nothing respelt, and not complete.
        assert!(!literalize_8bit_quoted(&mut buf));
        assert!(!matches!(try_parse(&buf), ParseStep::Done(..)));
        buf.extend_from_slice(&raw[18..]);
        let (resp, _) = parse_one(&buf);
        assert_eq!(list_name(&resp), "Корзина");
    }

    #[test]
    fn a_stray_quote_in_free_text_is_left_alone() {
        let mut buf = BytesMut::from("* OK [ALERT] it is \"fine\r\n".as_bytes());
        assert!(!literalize_8bit_quoted(&mut buf));
    }
}

#[cfg(test)]
mod upstream_timeout_tests {
    use super::*;
    use std::time::{Duration, Instant};
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
    use tokio::net::TcpListener;

    fn small() -> mw_net::UpstreamTimeouts {
        mw_net::UpstreamTimeouts {
            connect: Duration::from_millis(500),
            greeting: Duration::from_millis(300),
            read: Duration::from_millis(400),
            min_rate: 16 * 1024,
            ..Default::default()
        }
    }

    /// t63 item 0: a server that accepts and never greets, one that greets and
    /// then never answers a command, and one that trickles bytes are each cut
    /// off near their bound; an IDLE wait is not bounded here.
    #[tokio::test]
    async fn silent_stalled_and_trickling_servers_are_cut_off() {
        mw_net::with_upstream_timeouts(small(), async {
            for mode in ["silent", "stall", "trickle"] {
                let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
                let addr = listener.local_addr().unwrap();
                let server = tokio::spawn(async move {
                    let (sock, _) = listener.accept().await.unwrap();
                    let (rd, mut wr) = sock.into_split();
                    let mut reader = BufReader::new(rd);
                    if mode != "silent" {
                        wr.write_all(b"* OK ready\r\n").await.unwrap();
                        let mut line = String::new();
                        let _ = reader.read_line(&mut line).await;
                        if mode == "trickle" {
                            let _ = wr.write_all(b"* CAPABILITY IMAP4rev1").await;
                            loop {
                                if wr.write_all(b" X").await.is_err() {
                                    break;
                                }
                                tokio::time::sleep(Duration::from_millis(50)).await;
                            }
                        }
                    }
                    tokio::time::sleep(Duration::from_secs(30)).await;
                    drop((reader, wr));
                });
                let started = Instant::now();
                let result = async {
                    let (mut conn, _) = Connection::connect_via_with_tls(
                        None,
                        "127.0.0.1",
                        addr.port(),
                        TlsMode::Plaintext,
                        &mw_net::TlsOptions::default(),
                    )
                    .await?;
                    conn.execute("CAPABILITY").await.map(|_| ())
                }
                .await;
                assert!(result.is_err(), "{mode}: must fail");
                let bound = if mode == "silent" {
                    small().greeting
                } else {
                    small().read
                };
                assert!(
                    started.elapsed() < bound * 3,
                    "{mode}: {:?}",
                    started.elapsed()
                );
                server.abort();
            }
        })
        .await;
    }
}

#[cfg(test)]
mod upstream_size_tests {
    use super::*;
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
    use tokio::net::TcpListener;

    /// t63 F2: a response larger than the upstream message limit ends the
    /// connection with MESSAGE_TOO_LARGE instead of growing the buffer.
    #[tokio::test]
    async fn a_response_above_the_limit_is_refused() {
        let limits = mw_net::UpstreamTimeouts {
            max_message: 128 * 1024,
            ..Default::default()
        };
        mw_net::with_upstream_timeouts(limits, async {
            let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
            let addr = listener.local_addr().unwrap();
            let server = tokio::spawn(async move {
                let (sock, _) = listener.accept().await.unwrap();
                let (rd, mut wr) = sock.into_split();
                let mut reader = BufReader::new(rd);
                wr.write_all(b"* OK ready\r\n").await.unwrap();
                let mut line = String::new();
                let _ = reader.read_line(&mut line).await;
                let size = 1024 * 1024;
                let _ = wr
                    .write_all(format!("* 1 FETCH (UID 1 BODY[] {{{size}}}\r\n").as_bytes())
                    .await;
                let chunk = vec![b'x'; 64 * 1024];
                for _ in 0..(size / chunk.len()) {
                    if wr.write_all(&chunk).await.is_err() {
                        break;
                    }
                }
            });
            let (mut conn, _) = Connection::connect_via_with_tls(
                None,
                "127.0.0.1",
                addr.port(),
                TlsMode::Plaintext,
                &mw_net::TlsOptions::default(),
            )
            .await
            .unwrap();
            let error = conn.execute("UID FETCH 1 (BODY[])").await.unwrap_err();
            assert!(
                error
                    .to_string()
                    .contains(mw_engine::backend::MESSAGE_TOO_LARGE),
                "{error}"
            );
            assert!(
                conn.buf.len() <= 128 * 1024 + 64 * 1024 + 64 * 1024,
                "buffer bounded"
            );
            server.abort();
        })
        .await;
    }
}
