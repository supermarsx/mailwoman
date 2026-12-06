//! SendMail request bodies and protocol outcomes for a successful HTTP exchange.

use crate::{
    options::WBXML_CONTENT_TYPE,
    query::ProtocolVersion,
    wbxml::{self, Content, Element},
};

const COMPOSE: u8 = 21;
const RIGHTS_MANAGEMENT: u8 = 24;
const SEND_MAIL: u8 = 0x05;
const SAVE_IN_SENT_ITEMS: u8 = 0x08;
const MIME: u8 = 0x10;
const CLIENT_ID: u8 = 0x11;
const STATUS: u8 = 0x12;
const ACCOUNT_ID: u8 = 0x13;
const TEMPLATE_ID: u8 = 0x14;

#[derive(Debug, PartialEq, Eq)]
pub enum SendMail {
    /// EAS 2.5 through 12.1 specify the Sent Items preference in the query.
    LegacyMime(Vec<u8>),
    Compose {
        client_id: String,
        account_id: Option<String>,
        template_id: Option<String>,
        save_in_sent_items: bool,
        mime: Vec<u8>,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    WrongEncoding,
    InvalidMessage,
    BadWbxml,
}

impl std::fmt::Display for Error {
    fn fmt(&self, out: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        out.write_str(match self {
            Self::WrongEncoding => "incorrect SendMail body format for the protocol version",
            Self::InvalidMessage => "invalid SendMail message",
            Self::BadWbxml => "invalid SendMail WBXML",
        })
    }
}

impl std::error::Error for Error {}

pub fn send_mail_content_type(version: ProtocolVersion) -> &'static str {
    match version {
        ProtocolVersion::V2_5 | ProtocolVersion::V12_0 | ProtocolVersion::V12_1 => "message/rfc822",
        _ => WBXML_CONTENT_TYPE,
    }
}

impl SendMail {
    pub fn decode(version: ProtocolVersion, body: &[u8]) -> Result<Self, Error> {
        if send_mail_content_type(version) == "message/rfc822" {
            return if body.is_empty() || body.len() > wbxml::MAX_DOCUMENT_BYTES {
                Err(Error::InvalidMessage)
            } else {
                Ok(Self::LegacyMime(body.to_vec()))
            };
        }
        let root = wbxml::decode(body).map_err(|_| Error::BadWbxml)?;
        if (root.page, root.tag) != (COMPOSE, SEND_MAIL) {
            return Err(Error::InvalidMessage);
        }

        let (mut client_id, mut account_id, mut template_id, mut mime) = (None, None, None, None);
        let mut save_in_sent_items = false;
        for item in root.content {
            let Content::Element(child) = item else {
                return Err(Error::InvalidMessage);
            };
            match (child.page, child.tag) {
                (COMPOSE, CLIENT_ID) if client_id.is_none() => {
                    let id = single_text(child)?;
                    if id.chars().count() > 40 {
                        return Err(Error::InvalidMessage);
                    }
                    client_id = Some(id);
                }
                (COMPOSE, ACCOUNT_ID)
                    if version != ProtocolVersion::V14_0 && account_id.is_none() =>
                {
                    account_id = Some(single_text(child)?);
                }
                (RIGHTS_MANAGEMENT, TEMPLATE_ID)
                    if version != ProtocolVersion::V14_0 && template_id.is_none() =>
                {
                    template_id = Some(single_text(child)?);
                }
                (COMPOSE, SAVE_IN_SENT_ITEMS)
                    if child.content.is_empty() && !save_in_sent_items =>
                {
                    save_in_sent_items = true;
                }
                (COMPOSE, MIME) if mime.is_none() => {
                    let mut content = child.content.into_iter();
                    match (content.next(), content.next()) {
                        (Some(Content::Opaque(bytes)), None) if !bytes.is_empty() => {
                            mime = Some(bytes)
                        }
                        _ => return Err(Error::InvalidMessage),
                    }
                }
                _ => return Err(Error::InvalidMessage),
            }
        }

        Ok(Self::Compose {
            client_id: client_id.ok_or(Error::InvalidMessage)?,
            account_id,
            template_id,
            save_in_sent_items,
            mime: mime.ok_or(Error::InvalidMessage)?,
        })
    }

    pub fn encode(self, version: ProtocolVersion) -> Result<Vec<u8>, Error> {
        let legacy = send_mail_content_type(version) == "message/rfc822";
        match self {
            Self::LegacyMime(bytes)
                if legacy && !bytes.is_empty() && bytes.len() <= wbxml::MAX_DOCUMENT_BYTES =>
            {
                Ok(bytes)
            }
            Self::LegacyMime(_) if legacy => Err(Error::InvalidMessage),
            Self::Compose {
                client_id,
                account_id,
                template_id,
                save_in_sent_items,
                mime,
            } if !legacy => {
                if client_id.is_empty()
                    || client_id.chars().count() > 40
                    || mime.is_empty()
                    || account_id.as_ref().is_some_and(String::is_empty)
                    || template_id.as_ref().is_some_and(String::is_empty)
                    || (version == ProtocolVersion::V14_0
                        && (account_id.is_some() || template_id.is_some()))
                {
                    return Err(Error::InvalidMessage);
                }
                let mut children =
                    vec![element(COMPOSE, CLIENT_ID, vec![Content::Text(client_id)])];
                if let Some(id) = account_id {
                    children.push(element(COMPOSE, ACCOUNT_ID, vec![Content::Text(id)]));
                }
                if save_in_sent_items {
                    children.push(element(COMPOSE, SAVE_IN_SENT_ITEMS, vec![]));
                }
                children.push(element(COMPOSE, MIME, vec![Content::Opaque(mime)]));
                if let Some(id) = template_id {
                    children.push(element(
                        RIGHTS_MANAGEMENT,
                        TEMPLATE_ID,
                        vec![Content::Text(id)],
                    ));
                }
                wbxml::encode(&Element {
                    page: COMPOSE,
                    tag: SEND_MAIL,
                    content: children,
                })
                .map_err(|_| Error::BadWbxml)
            }
            _ => Err(Error::WrongEncoding),
        }
    }
}

/// Interpret an HTTP-success SendMail response. The caller handles transport
/// errors and owns any retry decision, as transmission may have succeeded.
pub fn decode_success_response(
    version: ProtocolVersion,
    body: &[u8],
) -> Result<Option<u16>, Error> {
    if body.is_empty() {
        return Ok(None);
    }
    if send_mail_content_type(version) != WBXML_CONTENT_TYPE {
        return Err(Error::WrongEncoding);
    }
    let response = wbxml::decode(body).map_err(|_| Error::BadWbxml)?;
    if (response.page, response.tag) != (COMPOSE, SEND_MAIL) {
        return Err(Error::InvalidMessage);
    }
    let mut children = response.content.into_iter();
    let (Some(Content::Element(status)), None) = (children.next(), children.next()) else {
        return Err(Error::InvalidMessage);
    };
    if (status.page, status.tag) != (COMPOSE, STATUS) {
        return Err(Error::InvalidMessage);
    }
    let status = single_text(status)?
        .parse::<u16>()
        .map_err(|_| Error::InvalidMessage)?;
    (status > 1)
        .then_some(Some(status))
        .ok_or(Error::InvalidMessage)
}

fn single_text(node: Element) -> Result<String, Error> {
    let mut content = node.content.into_iter();
    match (content.next(), content.next()) {
        (Some(Content::Text(value)), None) if !value.is_empty() => Ok(value),
        _ => Err(Error::InvalidMessage),
    }
}

fn element(page: u8, tag: u8, content: Vec<Content>) -> Content {
    Content::Element(Element { page, tag, content })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_opaque_mime_with_exact_bytes_and_sent_option() {
        let fixture = || SendMail::Compose {
            client_id: "mobile-42".into(),
            account_id: Some("selected".into()),
            template_id: None,
            save_in_sent_items: true,
            mime: b"MIME-Version: 1.0\r\n\r\nbinary\0\xff".to_vec(),
        };
        let bytes = fixture().encode(ProtocolVersion::V16_1).unwrap();
        assert_eq!(
            SendMail::decode(ProtocolVersion::V16_1, &bytes),
            Ok(fixture())
        );
        assert_eq!(
            fixture().encode(ProtocolVersion::V14_0),
            Err(Error::InvalidMessage)
        );
        assert_eq!(
            fixture().encode(ProtocolVersion::V12_1),
            Err(Error::WrongEncoding)
        );
    }

    #[test]
    fn distinguishes_empty_success_from_explicit_failure() {
        let version = ProtocolVersion::V16_1;
        assert_eq!(decode_success_response(version, &[]), Ok(None));
        let failure = wbxml::encode(&Element {
            page: COMPOSE,
            tag: SEND_MAIL,
            content: vec![element(COMPOSE, STATUS, vec![Content::Text("118".into())])],
        })
        .unwrap();
        assert_eq!(decode_success_response(version, &failure), Ok(Some(118)));
        assert_eq!(
            decode_success_response(ProtocolVersion::V12_1, &failure),
            Err(Error::WrongEncoding)
        );
    }
}
