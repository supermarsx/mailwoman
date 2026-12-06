//! FolderHierarchy:FolderSync as defined by MS-ASCMD sections 2.2.1.5 and 6.14–6.15.

use std::fmt;

use crate::query::ProtocolVersion;
use crate::wbxml::{self, Content, Element};

const PAGE: u8 = 0x07;
const DISPLAY_NAME: u8 = 0x07;
const SERVER_ID: u8 = 0x08;
const PARENT_ID: u8 = 0x09;
const TYPE: u8 = 0x0a;
const STATUS: u8 = 0x0c;
const CHANGES: u8 = 0x0e;
const ADD: u8 = 0x0f;
const DELETE: u8 = 0x10;
const UPDATE: u8 = 0x11;
const SYNC_KEY: u8 = 0x12;
const FOLDER_SYNC: u8 = 0x16;
const COUNT: u8 = 0x17;

pub const SUCCESS: u16 = 1;
pub const INVALID_SYNC_KEY: u16 = 9;
pub const INVALID_REQUEST: u16 = 10;

#[derive(Debug)]
pub enum Error {
    Wbxml(wbxml::Error),
    Invalid(&'static str),
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Wbxml(error) => write!(out, "FolderSync WBXML: {error}"),
            Self::Invalid(reason) => write!(out, "invalid FolderSync: {reason}"),
        }
    }
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Wbxml(error) => Some(error),
            Self::Invalid(_) => None,
        }
    }
}

impl From<wbxml::Error> for Error {
    fn from(error: wbxml::Error) -> Self {
        Self::Wbxml(error)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Request {
    /// Opaque server key. A client starts or resets the hierarchy with "0".
    pub sync_key: String,
}

impl Request {
    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        let mut children = children(wbxml::decode(bytes)?, FOLDER_SYNC)?;
        let sync_key = read_text(children.required(SYNC_KEY)?)?;
        children.finish()?;
        check_id(&sync_key)?;
        Ok(Self { sync_key })
    }

    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        check_id(&self.sync_key)?;
        Ok(wbxml::encode(&container(
            FOLDER_SYNC,
            [text(SYNC_KEY, &self.sync_key)],
        ))?)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Response {
    pub status: u16,
    pub sync_key: Option<String>,
    pub changes: Option<Changes>,
}

impl Response {
    pub fn decode(bytes: &[u8], version: ProtocolVersion) -> Result<Self, Error> {
        let mut children = children(wbxml::decode(bytes)?, FOLDER_SYNC)?;
        let status = read_number(children.required(STATUS)?)?;
        let sync_key = children.optional(SYNC_KEY).map(read_text).transpose()?;
        let changes = children
            .optional(CHANGES)
            .map(|changes| Changes::decode(changes, version))
            .transpose()?;
        children.finish()?;
        let response = Self {
            status,
            sync_key,
            changes,
        };
        response.validate()?;
        Ok(response)
    }

    pub fn encode(&self, version: ProtocolVersion) -> Result<Vec<u8>, Error> {
        self.validate()?;
        let mut fields = vec![text(STATUS, self.status.to_string())];
        if let Some(sync_key) = &self.sync_key {
            fields.push(text(SYNC_KEY, sync_key));
        }
        if let Some(changes) = &self.changes {
            fields.push(changes.encode(version)?);
        }
        Ok(wbxml::encode(&container(FOLDER_SYNC, fields))?)
    }

    fn validate(&self) -> Result<(), Error> {
        if self.status == 0 {
            return Err(Error::Invalid("status must be positive"));
        }
        if let Some(sync_key) = &self.sync_key {
            check_id(sync_key)?;
        }
        if self.status == SUCCESS && self.sync_key.as_deref().is_none_or(|key| key == "0") {
            return Err(Error::Invalid("success must return a synchronization key"));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Changes {
    /// When present, the Count on the wire must match the number of entries.
    pub include_count: bool,
    /// MS-ASCMD orders updates first, then deletions, then additions.
    pub entries: Vec<Change>,
}

impl Changes {
    fn decode(element: Element, version: ProtocolVersion) -> Result<Self, Error> {
        let mut children = children(element, CHANGES)?;
        let count = children
            .optional(COUNT)
            .map(read_number::<u32>)
            .transpose()?;
        let mut entries = Vec::new();
        for tag in [UPDATE, DELETE, ADD] {
            while let Some(element) = children.optional(tag) {
                entries.push(Change::decode(element, version)?);
            }
        }
        children.finish()?;
        if count.is_some_and(|count| entries.len() != count as usize) {
            return Err(Error::Invalid("Count differs from the number of changes"));
        }
        Ok(Self {
            include_count: count.is_some(),
            entries,
        })
    }

    fn encode(&self, version: ProtocolVersion) -> Result<Element, Error> {
        if !self.entries.iter().map(Change::order).is_sorted() {
            return Err(Error::Invalid("changes are out of schema order"));
        }
        let mut fields = Vec::new();
        if self.include_count {
            let count = u32::try_from(self.entries.len())
                .map_err(|_| Error::Invalid("Count out of range"))?;
            fields.push(text(COUNT, count.to_string()));
        }
        for change in &self.entries {
            fields.push(change.encode(version)?);
        }
        Ok(container(CHANGES, fields))
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Change {
    Add(Folder),
    Update(Folder),
    Delete { server_id: String },
}

impl Change {
    fn order(&self) -> u8 {
        match self {
            Self::Update(_) => 0,
            Self::Delete { .. } => 1,
            Self::Add(_) => 2,
        }
    }

    fn decode(element: Element, version: ProtocolVersion) -> Result<Self, Error> {
        let tag = element.tag;
        let mut children = children(element, tag)?;
        let server_id = read_text(children.required(SERVER_ID)?)?;
        check_id(&server_id)?;
        let change = if tag == DELETE {
            Self::Delete { server_id }
        } else {
            let folder = Folder {
                server_id,
                parent_id: read_text(children.required(PARENT_ID)?)?,
                display_name: read_text(children.required(DISPLAY_NAME)?)?,
                folder_type: read_number(children.required(TYPE)?)?,
            };
            folder.validate(version)?;
            if tag == ADD {
                Self::Add(folder)
            } else {
                Self::Update(folder)
            }
        };
        children.finish()?;
        Ok(change)
    }

    fn encode(&self, version: ProtocolVersion) -> Result<Element, Error> {
        match self {
            Self::Add(folder) => folder.encode(ADD, version),
            Self::Update(folder) => folder.encode(UPDATE, version),
            Self::Delete { server_id } => {
                check_id(server_id)?;
                Ok(container(DELETE, [text(SERVER_ID, server_id)]))
            }
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct Folder {
    pub server_id: String,
    /// "0" identifies the top-level parent.
    pub parent_id: String,
    pub display_name: String,
    pub folder_type: u8,
}

impl Folder {
    fn validate(&self, version: ProtocolVersion) -> Result<(), Error> {
        check_id(&self.server_id)?;
        check_id(&self.parent_id)?;
        if self.display_name.contains('\0') {
            return Err(Error::Invalid("DisplayName contains a NUL"));
        }
        let supports_recipient_cache = matches!(
            version,
            ProtocolVersion::V14_0
                | ProtocolVersion::V14_1
                | ProtocolVersion::V16_0
                | ProtocolVersion::V16_1
        );
        if !matches!(self.folder_type, 1..=19)
            || (self.folder_type == 19 && !supports_recipient_cache)
        {
            return Err(Error::Invalid(
                "Type is unsupported for the protocol version",
            ));
        }
        Ok(())
    }

    fn encode(&self, tag: u8, version: ProtocolVersion) -> Result<Element, Error> {
        self.validate(version)?;
        Ok(container(
            tag,
            [
                text(SERVER_ID, &self.server_id),
                text(PARENT_ID, &self.parent_id),
                text(DISPLAY_NAME, &self.display_name),
                text(TYPE, self.folder_type.to_string()),
            ],
        ))
    }
}

struct Children(std::iter::Peekable<std::vec::IntoIter<Content>>);

fn children(element: Element, tag: u8) -> Result<Children, Error> {
    if element.page != PAGE || element.tag != tag {
        return Err(Error::Invalid("unexpected element"));
    }
    Ok(Children(element.content.into_iter().peekable()))
}

impl Children {
    fn optional(&mut self, tag: u8) -> Option<Element> {
        let next = self.0.next_if(|item| {
            matches!(item,
            Content::Element(element) if element.page == PAGE && element.tag == tag)
        });
        let Some(Content::Element(element)) = next else {
            return None;
        };
        Some(element)
    }

    fn required(&mut self, tag: u8) -> Result<Element, Error> {
        self.optional(tag)
            .ok_or(Error::Invalid("missing or misplaced required field"))
    }

    fn finish(mut self) -> Result<(), Error> {
        if self.0.next().is_some() {
            return Err(Error::Invalid("unexpected, duplicated, or misplaced field"));
        }
        Ok(())
    }
}

fn check_id(value: &str) -> Result<(), Error> {
    if value.is_empty() || value.contains('\0') || value.chars().count() > 64 {
        return Err(Error::Invalid(
            "IDs and synchronization keys require 1 to 64 characters",
        ));
    }
    Ok(())
}

fn container(tag: u8, children: impl IntoIterator<Item = Element>) -> Element {
    Element::new(
        PAGE,
        tag,
        children.into_iter().map(Content::Element).collect(),
    )
}

fn text(tag: u8, value: impl Into<String>) -> Element {
    Element::new(PAGE, tag, vec![Content::Text(value.into())])
}

fn read_text(element: Element) -> Result<String, Error> {
    let mut value = String::new();
    for content in element.content {
        let Content::Text(part) = content else {
            return Err(Error::Invalid("expected inline text"));
        };
        if value.is_empty() {
            value = part;
        } else {
            value.push_str(&part);
        }
    }
    Ok(value)
}

fn read_number<T: std::str::FromStr>(element: Element) -> Result<T, Error> {
    let value = read_text(element)?;
    if !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(Error::Invalid("expected an unsigned decimal number"));
    }
    value
        .parse()
        .map_err(|_| Error::Invalid("number out of range"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn version(value: &str) -> ProtocolVersion {
        value.parse().unwrap()
    }

    #[test]
    fn initial_request_matches_the_folder_hierarchy_wire_tokens() {
        let request = Request {
            sync_key: "0".into(),
        };
        let wire = [3, 1, 106, 0, 0, 7, 0x56, 0x52, 3, b'0', 0, 1, 1];
        assert_eq!(request.encode().unwrap(), wire);
        assert_eq!(Request::decode(&wire).unwrap(), request);
    }

    #[test]
    fn mixed_changes_and_error_responses_round_trip() {
        let folder = Folder {
            server_id: "mail-3".into(),
            parent_id: "0".into(),
            display_name: "Música".into(),
            folder_type: 12,
        };
        for response in [
            Response {
                status: SUCCESS,
                sync_key: Some("opaque key".into()),
                changes: Some(Changes {
                    include_count: true,
                    entries: vec![
                        Change::Update(folder.clone()),
                        Change::Delete {
                            server_id: "old".into(),
                        },
                        Change::Add(Folder {
                            server_id: "new".into(),
                            ..folder.clone()
                        }),
                    ],
                }),
            },
            Response {
                status: INVALID_SYNC_KEY,
                sync_key: None,
                changes: None,
            },
        ] {
            let version = version("16.1");
            let encoded = response.encode(version).unwrap();
            assert_eq!(Response::decode(&encoded, version).unwrap(), response);
        }
    }

    #[test]
    fn rejects_invalid_count_missing_key_and_duplicate_request_fields() {
        for fields in [
            vec![text(STATUS, "1")],
            vec![
                text(STATUS, "1"),
                text(SYNC_KEY, "new"),
                container(CHANGES, [text(COUNT, "1")]),
            ],
        ] {
            let bytes = wbxml::encode(&container(FOLDER_SYNC, fields)).unwrap();
            assert!(Response::decode(&bytes, version("16.1")).is_err());
        }
        let bytes = wbxml::encode(&container(
            FOLDER_SYNC,
            [text(SYNC_KEY, "0"), text(SYNC_KEY, "1")],
        ))
        .unwrap();
        assert!(Request::decode(&bytes).is_err());
    }

    #[test]
    fn recipient_information_cache_requires_14_or_later() {
        let response = Response {
            status: SUCCESS,
            sync_key: Some("next".into()),
            changes: Some(Changes {
                include_count: false,
                entries: vec![Change::Add(Folder {
                    server_id: "recipients".into(),
                    parent_id: "0".into(),
                    display_name: "Recipients".into(),
                    folder_type: 19,
                })],
            }),
        };
        let encoded = response.encode(version("14.0")).unwrap();
        assert_eq!(
            Response::decode(&encoded, version("14.0")).unwrap(),
            response
        );
        assert!(Response::decode(&encoded, version("12.1")).is_err());
        assert!(response.encode(version("12.1")).is_err());
    }
}
