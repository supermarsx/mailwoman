//! Ping command encoding and parsing for MS-ASCMD sections 2.2.1.13 and 3.1.5.8.
//! The caller resolves saved settings, policy limits, folder access, and waiting.

use std::{fmt, str::FromStr};

use crate::query::ProtocolVersion;
use crate::wbxml::{self, Content, Element};

const PAGE: u8 = 0x0d;
const PING: u8 = 0x05;
const STATUS: u8 = 0x07;
const HEARTBEAT: u8 = 0x08;
const FOLDERS: u8 = 0x09;
const FOLDER: u8 = 0x0a;
const ID: u8 = 0x0b;
const CLASS: u8 = 0x0c;
const MAX_FOLDERS: u8 = 0x0d;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Error {
    Wbxml(wbxml::Error),
    Invalid(&'static str),
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Wbxml(error) => write!(out, "Ping WBXML: {error}"),
            Self::Invalid(reason) => write!(out, "invalid Ping: {reason}"),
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

/// Missing fields reuse the associated device's previous settings. When both
/// are absent, the request has an empty HTTP body.
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Request {
    pub heartbeat_seconds: Option<i64>,
    pub folders: Option<Vec<Folder>>,
}

impl Request {
    pub fn decode(bytes: &[u8], version: ProtocolVersion) -> Result<Self, Error> {
        if bytes.is_empty() {
            return Ok(Self::default());
        }
        let mut request = Self::default();
        for field in children(wbxml::decode(bytes)?, PING)? {
            let field = field?;
            match field.tag {
                HEARTBEAT if request.heartbeat_seconds.is_none() => {
                    request.heartbeat_seconds = Some(number(field)?);
                }
                FOLDERS if request.folders.is_none() => {
                    let folders: Vec<_> = children(field, FOLDERS)?
                        .map(|child| Folder::decode(child?, version))
                        .collect::<Result<_, _>>()?;
                    if folders.is_empty() {
                        return Err(Error::Invalid("empty folder list"));
                    }
                    request.folders = Some(folders);
                }
                _ => return Err(Error::Invalid("unexpected or repeated request field")),
            }
        }
        if request == Self::default() {
            return Err(Error::Invalid("a WBXML request needs at least one setting"));
        }
        Ok(request)
    }

    pub fn encode(&self, version: ProtocolVersion) -> Result<Vec<u8>, Error> {
        let mut fields = Vec::new();
        if let Some(seconds) = self.heartbeat_seconds {
            fields.push(text(HEARTBEAT, seconds.to_string()));
        }
        if let Some(folders) = &self.folders {
            if folders.is_empty() {
                return Err(Error::Invalid("empty folder list"));
            }
            fields.push(container(
                FOLDERS,
                folders
                    .iter()
                    .map(|folder| folder.encode(version))
                    .collect::<Result<Vec<_>, _>>()?,
            ));
        }
        if fields.is_empty() {
            return Ok(Vec::new());
        }
        Ok(wbxml::encode(&container(PING, fields))?)
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Folder {
    pub id: String,
    pub class: Class,
}

impl Folder {
    fn decode(element: Element, version: ProtocolVersion) -> Result<Self, Error> {
        let (mut id, mut class) = (None, None);
        for field in children(element, FOLDER)? {
            let field = field?;
            match field.tag {
                ID if id.is_none() => id = Some(folder_id(read_text(field)?)?),
                CLASS if class.is_none() => {
                    class = Some(Class::decode(&read_text(field)?, version)?)
                }
                _ => return Err(Error::Invalid("unexpected or repeated folder field")),
            }
        }
        Ok(Self {
            id: id.ok_or(Error::Invalid("missing folder ID"))?,
            class: class.ok_or(Error::Invalid("missing folder class"))?,
        })
    }

    fn encode(&self, version: ProtocolVersion) -> Result<Element, Error> {
        check_folder_id(&self.id)?;
        Ok(container(
            FOLDER,
            [
                text(ID, &self.id),
                text(CLASS, self.class.wire_name(version)?),
            ],
        ))
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Class {
    Email,
    Calendar,
    Contacts,
    Tasks,
    Notes,
}

impl Class {
    fn decode(name: &str, version: ProtocolVersion) -> Result<Self, Error> {
        match name {
            "Email" => Ok(Self::Email),
            "Calendar" => Ok(Self::Calendar),
            "Contacts" => Ok(Self::Contacts),
            "Tasks" => Ok(Self::Tasks),
            "Notes" if !legacy(version) => Ok(Self::Notes),
            _ => Err(Error::Invalid("unsupported folder class")),
        }
    }

    fn wire_name(self, version: ProtocolVersion) -> Result<&'static str, Error> {
        match self {
            Self::Email => Ok("Email"),
            Self::Calendar => Ok("Calendar"),
            Self::Contacts => Ok("Contacts"),
            Self::Tasks => Ok("Tasks"),
            Self::Notes if !legacy(version) => Ok("Notes"),
            Self::Notes => Err(Error::Invalid("unsupported folder class")),
        }
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Response {
    NoChanges,
    Changes(Vec<String>),
    MissingParameters,
    InvalidRequest,
    HeartbeatOutOfRange(u32),
    TooManyFolders(u32),
    FolderSyncRequired,
    ServerError,
    /// Common MS-ASCMD 1xx error status for versions 14.0 and later.
    CommonError(u16),
}

impl Response {
    pub const fn status(&self) -> u16 {
        match self {
            Self::NoChanges => 1,
            Self::Changes(_) => 2,
            Self::MissingParameters => 3,
            Self::InvalidRequest => 4,
            Self::HeartbeatOutOfRange(_) => 5,
            Self::TooManyFolders(_) => 6,
            Self::FolderSyncRequired => 7,
            Self::ServerError => 8,
            Self::CommonError(code) => *code,
        }
    }

    pub fn decode(bytes: &[u8], version: ProtocolVersion) -> Result<Self, Error> {
        let (mut status, mut folders, mut heartbeat, mut max_folders) = (None, None, None, None);
        for field in children(wbxml::decode(bytes)?, PING)? {
            let field = field?;
            match field.tag {
                STATUS if status.is_none() => status = Some(number::<u16>(field)?),
                FOLDERS if folders.is_none() => {
                    folders = Some(
                        children(field, FOLDERS)?
                            .map(|child| {
                                let child = child?;
                                if child.tag != FOLDER {
                                    return Err(Error::Invalid("expected a changed folder ID"));
                                }
                                folder_id(read_text(child)?)
                            })
                            .collect::<Result<Vec<_>, _>>()?,
                    );
                }
                HEARTBEAT if heartbeat.is_none() => heartbeat = Some(number(field)?),
                MAX_FOLDERS if max_folders.is_none() => max_folders = Some(number(field)?),
                _ => return Err(Error::Invalid("unexpected or repeated response field")),
            }
        }
        match (status, folders, heartbeat, max_folders) {
            (Some(1), None, None, None) => Ok(Self::NoChanges),
            (Some(2), Some(folders), None, None) if !folders.is_empty() => {
                Ok(Self::Changes(folders))
            }
            (Some(3), None, None, None) => Ok(Self::MissingParameters),
            (Some(4), None, None, None) => Ok(Self::InvalidRequest),
            (Some(5), None, Some(seconds), None) => Ok(Self::HeartbeatOutOfRange(seconds)),
            (Some(6), None, None, Some(max_folders)) => Ok(Self::TooManyFolders(max_folders)),
            (Some(7), None, None, None) => Ok(Self::FolderSyncRequired),
            (Some(8), None, None, None) => Ok(Self::ServerError),
            (Some(code @ 101..=199), None, None, None) if !legacy(version) => {
                Ok(Self::CommonError(code))
            }
            _ => Err(Error::Invalid("status and response fields do not match")),
        }
    }

    pub fn encode(&self, version: ProtocolVersion) -> Result<Vec<u8>, Error> {
        let mut fields = vec![text(STATUS, self.status().to_string())];
        match self {
            Self::Changes(ids) => {
                if ids.is_empty() {
                    return Err(Error::Invalid("missing changed folder IDs"));
                }
                for id in ids {
                    check_folder_id(id)?;
                }
                fields.push(container(FOLDERS, ids.iter().map(|id| text(FOLDER, id))));
            }
            Self::HeartbeatOutOfRange(seconds) => fields.push(text(HEARTBEAT, seconds.to_string())),
            Self::TooManyFolders(maximum) => fields.push(text(MAX_FOLDERS, maximum.to_string())),
            Self::CommonError(code) if legacy(version) || !(101..=199).contains(code) => {
                return Err(Error::Invalid("unsupported common status"));
            }
            _ => {}
        }
        Ok(wbxml::encode(&container(PING, fields))?)
    }
}

fn legacy(version: ProtocolVersion) -> bool {
    matches!(
        version,
        ProtocolVersion::V2_5 | ProtocolVersion::V12_0 | ProtocolVersion::V12_1
    )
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

fn children(
    element: Element,
    tag: u8,
) -> Result<impl Iterator<Item = Result<Element, Error>>, Error> {
    if element.page != PAGE || element.tag != tag {
        return Err(Error::Invalid("unexpected container"));
    }
    Ok(element.content.into_iter().map(|content| match content {
        Content::Element(child) if child.page == PAGE => Ok(child),
        _ => Err(Error::Invalid("expected a Ping child element")),
    }))
}

fn read_text(element: Element) -> Result<String, Error> {
    let mut content = element.content.into_iter();
    match (content.next(), content.next()) {
        (Some(Content::Text(value)), None) => Ok(value),
        _ => Err(Error::Invalid("expected a single inline string")),
    }
}

fn number<T: FromStr>(element: Element) -> Result<T, Error> {
    read_text(element)?
        .trim_matches([' ', '\t', '\r', '\n'])
        .parse()
        .map_err(|_| Error::Invalid("invalid integer"))
}

fn check_folder_id(id: &str) -> Result<(), Error> {
    if id.is_empty() || id.contains('\0') || id.chars().take(65).count() > 64 {
        return Err(Error::Invalid("invalid folder ID length or content"));
    }
    Ok(())
}

fn folder_id(id: String) -> Result<String, Error> {
    check_folder_id(&id)?;
    Ok(id)
}

#[cfg(test)]
mod tests {
    use super::*;

    const CURRENT: ProtocolVersion = ProtocolVersion::V16_1;

    #[test]
    fn full_ping_matches_the_documented_request() {
        // MS-ASCMD §4.8.1 watches the email folder with ID 5 for 80 seconds.
        let wire = [
            3, 1, 106, 0, 0, 13, 0x45, 0x48, 3, b'8', b'0', 0, 1, 0x49, 0x4a, 0x4b, 3, b'5', 0, 1,
            0x4c, 3, b'E', b'm', b'a', b'i', b'l', 0, 1, 1, 1, 1,
        ];
        let expected = Request {
            heartbeat_seconds: Some(80),
            folders: Some(vec![Folder {
                id: "5".into(),
                class: Class::Email,
            }]),
        };
        assert_eq!(Request::decode(&wire, CURRENT).unwrap(), expected);
        assert_eq!(expected.encode(CURRENT).unwrap(), wire);
    }

    #[test]
    fn accepts_empty_http_bodies_and_single_setting_updates() {
        let empty = Request::decode(&[], CURRENT).unwrap();
        assert_eq!(empty, Request::default());
        assert!(empty.encode(CURRENT).unwrap().is_empty());
        let update = Request {
            heartbeat_seconds: Some(-1),
            ..Request::default()
        };
        let wire = update.encode(CURRENT).unwrap();
        assert_eq!(Request::decode(&wire, CURRENT).unwrap(), update);
        let update = Request {
            folders: Some(vec![Folder {
                id: "C".into(),
                class: Class::Calendar,
            }]),
            ..Request::default()
        };
        assert_eq!(
            Request::decode(&update.encode(CURRENT).unwrap(), CURRENT).unwrap(),
            update
        );
        assert!(Request::decode(&[3, 1, 106, 0, 0, 13, PING], CURRENT).is_err());
    }

    #[test]
    fn checks_folder_fields_classes_and_version() {
        let notes = Request {
            folders: Some(vec![Folder {
                id: "notes".into(),
                class: Class::Notes,
            }]),
            ..Request::default()
        };
        let old = ProtocolVersion::V12_1;
        assert!(notes.encode(old).is_err());
        let bytes = notes.encode(CURRENT).unwrap();
        assert!(Request::decode(&bytes, old).is_err());
        let malformed = [
            container(FOLDERS, []),
            container(FOLDERS, [container(FOLDER, [text(ID, "missing-class")])]),
            container(
                FOLDERS,
                [container(
                    FOLDER,
                    [text(ID, "id"), text(ID, "again"), text(CLASS, "Email")],
                )],
            ),
            container(
                FOLDERS,
                [container(FOLDER, [text(ID, "id"), text(CLASS, "SMS")])],
            ),
            container(
                FOLDERS,
                [container(
                    FOLDER,
                    [text(ID, "a".repeat(65)), text(CLASS, "Email")],
                )],
            ),
        ];
        for element in malformed {
            let bytes = wbxml::encode(&container(PING, [element])).unwrap();
            assert!(Request::decode(&bytes, CURRENT).is_err());
        }
    }

    #[test]
    fn response_statuses_round_trip_with_their_required_payloads() {
        let changes = [
            3, 1, 106, 0, 0, 13, 0x45, 0x47, 3, b'2', 0, 1, 0x49, 0x4a, 3, b'5', 0, 1, 1, 1,
        ];
        assert_eq!(
            Response::decode(&changes, CURRENT).unwrap(),
            Response::Changes(vec!["5".into()])
        );
        assert_eq!(
            Response::Changes(vec!["5".into()]).encode(CURRENT).unwrap(),
            changes
        );

        for response in [
            Response::NoChanges,
            Response::MissingParameters,
            Response::InvalidRequest,
            Response::HeartbeatOutOfRange(60),
            Response::TooManyFolders(10),
            Response::FolderSyncRequired,
            Response::ServerError,
            Response::CommonError(142),
        ] {
            assert_eq!(
                Response::decode(&response.encode(CURRENT).unwrap(), CURRENT).unwrap(),
                response
            );
        }
    }

    #[test]
    fn rejects_missing_or_extra_status_payloads() {
        for fields in [
            vec![text(STATUS, "2"), container(FOLDERS, [])],
            vec![text(STATUS, "5")],
            vec![text(STATUS, "6"), text(HEARTBEAT, "60")],
            vec![text(STATUS, "7"), text(MAX_FOLDERS, "10")],
            vec![text(STATUS, "8"), text(STATUS, "8")],
            vec![text(STATUS, "0")],
        ] {
            let bytes = wbxml::encode(&container(PING, fields)).unwrap();
            assert!(Response::decode(&bytes, CURRENT).is_err());
        }
        assert!(Response::Changes(Vec::new()).encode(CURRENT).is_err());
        assert!(Response::CommonError(8).encode(CURRENT).is_err());
        assert!(
            Response::CommonError(142)
                .encode(ProtocolVersion::V12_1)
                .is_err()
        );
    }
}
