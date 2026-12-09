use mail_parser::{MessageParser, MimeHeaders};
use mw_jmap::Email;
use mw_search::MimeMetadataQuery;

pub(crate) fn envelope_terms(email: &Email) -> Vec<String> {
    let mut terms = Vec::new();
    for recipient in email.bcc.iter().flatten().take(128) {
        terms.extend(MimeMetadataQuery::Bcc(recipient.email.clone()).term());
        if let Some(name) = &recipient.name {
            terms.extend(MimeMetadataQuery::Bcc(name.clone()).term());
            for word in name.split_whitespace().take(16) {
                terms.extend(MimeMetadataQuery::Bcc(word.to_owned()).term());
            }
        }
    }
    for id in email.message_id.iter().flatten().take(128) {
        terms.extend(MimeMetadataQuery::MessageId(id.clone()).term());
    }
    if email.attachments.iter().any(|part| {
        part.r#type
            .as_deref()
            .is_some_and(|kind| kind.starts_with("image/"))
            && part.disposition.as_deref() != Some("attachment")
            && (part.cid.is_some()
                || part.disposition.as_deref() == Some("inline") && part.name.is_none())
    }) {
        terms.extend(MimeMetadataQuery::InlineImage.term());
    }
    add_link_evidence(&mut terms, email);
    terms.sort_unstable();
    terms.dedup();
    terms
}

fn add_link_evidence(terms: &mut Vec<String>, email: &Email) {
    let mut remaining = 128 * 1024;
    for (parts, html) in [(&email.text_body, false), (&email.html_body, true)] {
        for body in parts
            .iter()
            .filter_map(|part| email.body_values.get(part.part_id.as_deref()?))
        {
            let take = body
                .value
                .floor_char_boundary(remaining.min(body.value.len()));
            let prefix = &body.value[..take];
            remaining -= take;
            if html && may_have_supported_host(prefix) {
                for link in mw_mime::html_link_targets(prefix) {
                    add_link(terms, &link);
                }
            } else if !html {
                for link in prefix.split_whitespace() {
                    let link = link
                        .trim_start_matches(['<', '(', '[', '"', '\''])
                        .trim_end_matches(['>', ')', ']', '"', '\'', '.', ',', ';']);
                    add_link(terms, link);
                }
            }
            if remaining == 0 {
                return;
            }
        }
    }
}

fn may_have_supported_host(html: &str) -> bool {
    let bytes = html.as_bytes();
    [b"google.com".as_slice(), b"youtube.com", b"youtu.be"]
        .iter()
        .any(|host| {
            bytes
                .windows(host.len())
                .any(|window| window.eq_ignore_ascii_case(host))
        })
}

fn add_link(terms: &mut Vec<String>, raw: &str) {
    // Only classify explicit HTTP(S) links we can validate without a lookup.
    let raw = raw.trim();
    if raw.len() > 2048
        || !["http://", "https://"].iter().any(|scheme| {
            raw.get(..scheme.len())
                .is_some_and(|prefix| prefix.eq_ignore_ascii_case(scheme))
        })
    {
        return;
    }
    let Ok(url) = url::Url::parse(raw) else {
        return;
    };
    if !matches!(url.scheme(), "http" | "https")
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return;
    }
    let kind = match (url.host_str(), url.path()) {
        (Some("youtu.be"), path) if path.len() > 1 => MimeMetadataQuery::Youtube,
        (Some("youtube.com" | "www.youtube.com" | "m.youtube.com"), "/watch")
            if url
                .query_pairs()
                .any(|(key, value)| key == "v" && !value.is_empty()) =>
        {
            MimeMetadataQuery::Youtube
        }
        (Some("youtube.com" | "www.youtube.com" | "m.youtube.com"), path)
            if ["/shorts/", "/live/", "/embed/"].iter().any(|prefix| {
                path.strip_prefix(prefix)
                    .is_some_and(|rest| !rest.is_empty())
            }) =>
        {
            MimeMetadataQuery::Youtube
        }
        (Some("drive.google.com"), path)
            if path.starts_with("/file/d/")
                || path.starts_with("/drive/folders/")
                || (path == "/open"
                    && url
                        .query_pairs()
                        .any(|(key, value)| key == "id" && !value.is_empty())) =>
        {
            MimeMetadataQuery::Drive
        }
        (Some("docs.google.com"), path) if path.starts_with("/document/d/") => {
            MimeMetadataQuery::Document
        }
        (Some("docs.google.com"), path) if path.starts_with("/spreadsheets/d/") => {
            MimeMetadataQuery::Spreadsheet
        }
        (Some("docs.google.com"), path) if path.starts_with("/presentation/d/") => {
            MimeMetadataQuery::Presentation
        }
        _ => return,
    };
    if matches!(
        kind,
        MimeMetadataQuery::Document
            | MimeMetadataQuery::Spreadsheet
            | MimeMetadataQuery::Presentation
    ) {
        terms.extend(MimeMetadataQuery::Drive.term());
    }
    terms.extend(kind.term());
}

pub(crate) fn add_raw_headers(terms: &mut Vec<String>, raw: &[u8]) {
    const MAX_HEADER_BYTES: usize = 256 * 1024;
    let prefix = &raw[..raw.len().min(MAX_HEADER_BYTES)];
    if prefix.len() != raw.len()
        && !prefix.windows(2).any(|bytes| bytes == b"\n\n")
        && !prefix.windows(4).any(|bytes| bytes == b"\r\n\r\n")
    {
        return;
    }
    let Some(message) = MessageParser::default().parse_headers(prefix) else {
        return;
    };
    for header in message.headers().iter().take(256) {
        let name = header.name.as_str();
        let start = header.offset_start as usize;
        let end = header.offset_end as usize;
        let value = prefix
            .get(start..end)
            .and_then(|bytes| std::str::from_utf8(bytes).ok());
        add_header(terms, name, value);
    }
    if message
        .root_part()
        .content_type()
        .is_some_and(|kind| match (kind.ctype(), kind.subtype()) {
            ("multipart", Some("encrypted")) => kind
                .attribute("protocol")
                .is_some_and(|value| value.eq_ignore_ascii_case("application/pgp-encrypted")),
            ("application", Some("pkcs7-mime" | "x-pkcs7-mime")) => {
                kind.attribute("smime-type").is_some_and(|value| {
                    matches!(
                        value.to_ascii_lowercase().as_str(),
                        "enveloped-data" | "authenveloped-data"
                    )
                })
            }
            _ => false,
        })
    {
        terms.extend(MimeMetadataQuery::Encrypted.term());
    }
    terms.sort_unstable();
    terms.dedup();
}

pub(crate) fn add_projected_headers(terms: &mut Vec<String>, headers: &[(String, String)]) {
    for (name, value) in headers.iter().take(256) {
        add_header(terms, name, Some(value));
    }
    terms.sort_unstable();
    terms.dedup();
}

fn add_header(terms: &mut Vec<String>, name: &str, value: Option<&str>) {
    terms.extend(
        MimeMetadataQuery::Header {
            name: name.into(),
            value: None,
        }
        .term(),
    );
    let Some(value) = value.filter(|value| value.len() <= 2048) else {
        return;
    };
    if name.eq_ignore_ascii_case("delivered-to") {
        let value = value.trim().trim_matches(['<', '>']).trim();
        if mw_mime::validate_mailbox(value).is_ok() {
            terms.extend(MimeMetadataQuery::DeliveredTo(value.into()).term());
        }
    }
    terms.extend(
        MimeMetadataQuery::Header {
            name: name.into(),
            value: Some(value.into()),
        }
        .term(),
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn indexes_actual_recipient_and_root_header_evidence() {
        let raw = b"To: owner@example.org\r\nBcc: Hidden User <hidden@example.org>\r\n\
            Delivered-To: <alias@example.org>\r\nMessage-ID: <retained@example.org>\r\n\
            X-Calendar: first\r\n\tsecond\r\nContent-Type: application/pkcs7-mime; smime-type=enveloped-data\r\n\r\nopaque";
        let parsed = mw_mime::parse(raw).unwrap();
        let mut terms = envelope_terms(&parsed.email);
        add_raw_headers(&mut terms, raw);
        for expected in [
            MimeMetadataQuery::Bcc("hidden@example.org".into()),
            MimeMetadataQuery::Bcc("Hidden User".into()),
            MimeMetadataQuery::DeliveredTo("alias@example.org".into()),
            MimeMetadataQuery::MessageId("retained@example.org".into()),
            MimeMetadataQuery::Header {
                name: "X-Calendar".into(),
                value: Some("first second".into()),
            },
            MimeMetadataQuery::Encrypted,
        ] {
            assert!(terms.contains(&expected.term().unwrap()), "{expected:?}");
        }
        assert!(
            !terms.contains(
                &MimeMetadataQuery::DeliveredTo("owner@example.org".into())
                    .term()
                    .unwrap()
            )
        );
        assert!(terms.iter().all(|term| !term.contains("first second")));
    }

    #[test]
    fn recognizes_provider_links_without_matching_lookalike_hosts_or_non_links() {
        let raw = b"Subject: Links\r\nContent-Type: text/html\r\n\r\n\
            <a href=\"https://docs.google.com/document/d/123/edit\">Doc</a>\
            <a href=\"https://youtube.com/watch?v=234\">Video</a>\
            <a href=\"https://docs.google.com.invalid/spreadsheets/d/345\">Other</a>\
            <!-- <a href=\"https://docs.google.com/presentation/d/456\">Comment</a> -->";
        let email = mw_mime::parse(raw).unwrap().email;
        let terms = envelope_terms(&email);
        for expected in [
            MimeMetadataQuery::Drive,
            MimeMetadataQuery::Document,
            MimeMetadataQuery::Youtube,
        ] {
            assert!(terms.contains(&expected.term().unwrap()), "{expected:?}");
        }
        for excluded in [
            MimeMetadataQuery::Spreadsheet,
            MimeMetadataQuery::Presentation,
        ] {
            assert!(!terms.contains(&excluded.term().unwrap()), "{excluded:?}");
        }
    }

    #[test]
    fn keeps_projected_delivery_and_omits_attached_images_from_inline_evidence() {
        let image = mw_jmap::EmailBodyPart {
            part_id: None,
            blob_id: None,
            size: 0,
            r#type: Some("image/png".into()),
            charset: None,
            name: None,
            cid: Some("resource@example.org".into()),
            disposition: Some("attachment".into()),
        };
        let mut email = Email {
            attachments: vec![image],
            ..Default::default()
        };
        let inline = MimeMetadataQuery::InlineImage.term().unwrap();
        let mut terms = envelope_terms(&email);
        assert!(!terms.contains(&inline));
        add_projected_headers(
            &mut terms,
            &[("delivered-to".into(), "worker@example.org".into())],
        );
        assert!(
            terms.contains(
                &MimeMetadataQuery::DeliveredTo("worker@example.org".into())
                    .term()
                    .unwrap()
            )
        );
        email.attachments[0].disposition = Some("inline".into());
        assert!(envelope_terms(&email).contains(&inline));
    }
}
