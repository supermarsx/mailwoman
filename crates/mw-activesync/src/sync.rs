//! AirSync:Sync envelopes for ActiveSync 16.1. Collection state, application
//! data interpretation, and zero-length HTTP Sync replay belong to callers.

use std::{collections::VecDeque, fmt};

use crate::wbxml::{self, Content, Element};

const AIRSYNC: u8 = 0;
const AIRSYNC_BASE: u8 = 0x11;
const EMAIL2: u8 = 0x16;
const SYNC: u8 = 0x05;
const RESPONSES: u8 = 0x06;
const ADD: u8 = 0x07;
const CHANGE: u8 = 0x08;
const DELETE: u8 = 0x09;
const FETCH: u8 = 0x0a;
const SYNC_KEY: u8 = 0x0b;
const CLIENT_ID: u8 = 0x0c;
const SERVER_ID: u8 = 0x0d;
const STATUS: u8 = 0x0e;
const COLLECTION: u8 = 0x0f;
const CLASS: u8 = 0x10;
const COLLECTION_ID: u8 = 0x12;
const GET_CHANGES: u8 = 0x13;
const MORE_AVAILABLE: u8 = 0x14;
const WINDOW_SIZE: u8 = 0x15;
const COMMANDS: u8 = 0x16;
const OPTIONS: u8 = 0x17;
const COLLECTIONS: u8 = 0x1c;
const APPLICATION_DATA: u8 = 0x1d;
const DELETES_AS_MOVES: u8 = 0x1e;
const SUPPORTED: u8 = 0x20;
const SOFT_DELETE: u8 = 0x21;
const WAIT: u8 = 0x24;
const LIMIT: u8 = 0x25;
const PARTIAL: u8 = 0x26;
const CONVERSATION_MODE: u8 = 0x27;
const HEARTBEAT_INTERVAL: u8 = 0x29;
const INSTANCE_ID: u8 = 0x2d;
const SEND: u8 = 0x17;

pub const SUCCESS: u16 = 1;
pub const INVALID_SYNC_KEY: u16 = 3;
pub const PROTOCOL_ERROR: u16 = 4;
pub const INVALID_INTERVAL: u16 = 14;
pub const TOO_MANY_COLLECTIONS: u16 = 15;

#[derive(Debug)]
pub enum Error {
    Wbxml(wbxml::Error),
    Invalid(&'static str),
    /// Valid integer, but outside the protocol's interval range. Servers can
    /// return status 14 with this limit in the units of the requested field.
    IntervalLimit(u32),
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Wbxml(error) => write!(out, "Sync WBXML: {error}"),
            Self::Invalid(reason) => write!(out, "invalid Sync: {reason}"),
            Self::IntervalLimit(limit) => write!(
                out,
                "Sync interval is outside the allowed range (limit {limit})"
            ),
        }
    }
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::Wbxml(error) => Some(error),
            _ => None,
        }
    }
}

impl From<wbxml::Error> for Error {
    fn from(error: wbxml::Error) -> Self {
        Self::Wbxml(error)
    }
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Request {
    pub collections: Vec<CollectionRequest>,
    pub wait_minutes: Option<u32>,
    pub heartbeat_seconds: Option<u32>,
    pub window_size: Option<u32>,
    pub partial: bool,
}

impl Request {
    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        let mut fields = Fields::new(wbxml::decode(bytes)?, SYNC)?;
        let collections = fields
            .take(AIRSYNC, COLLECTIONS)
            .map(|element| parse_list(element, COLLECTIONS, CollectionRequest::decode, true))
            .transpose()?
            .unwrap_or_default();
        let wait_minutes = fields.signed(WAIT)?;
        let heartbeat_seconds = fields.signed(HEARTBEAT_INTERVAL)?;
        let window_size = fields.unsigned(WINDOW_SIZE)?;
        let partial = fields.marker(AIRSYNC, PARTIAL)?;
        fields.finish()?;
        if wait_minutes.is_some() && heartbeat_seconds.is_some() {
            return Err(Error::Invalid(
                "Wait and HeartbeatInterval are mutually exclusive",
            ));
        }
        let request = Self {
            collections,
            wait_minutes: check_interval(wait_minutes, 1, 59)?,
            heartbeat_seconds: check_interval(heartbeat_seconds, 60, 3540)?,
            window_size,
            partial,
        };
        request.validate()?;
        Ok(request)
    }

    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        self.validate()?;
        check_interval(self.wait_minutes.map(i64::from), 1, 59)?;
        check_interval(self.heartbeat_seconds.map(i64::from), 60, 3540)?;
        let mut fields = Vec::new();
        add_list(
            &mut fields,
            COLLECTIONS,
            &self.collections,
            CollectionRequest::encode,
        )?;
        fields.extend(self.wait_minutes.map(|value| number(WAIT, value)));
        fields.extend(
            self.heartbeat_seconds
                .map(|value| number(HEARTBEAT_INTERVAL, value)),
        );
        fields.extend(self.window_size.map(|value| number(WINDOW_SIZE, value)));
        fields.extend(self.partial.then(|| marker(AIRSYNC, PARTIAL)));
        Ok(wbxml::encode(&container(SYNC, fields))?)
    }

    fn validate(&self) -> Result<(), Error> {
        if self.wait_minutes.is_some() && self.heartbeat_seconds.is_some() {
            return Err(Error::Invalid(
                "Wait and HeartbeatInterval are mutually exclusive",
            ));
        }
        if self.collections.is_empty()
            && !(self.partial
                && (self.wait_minutes.is_some()
                    || self.heartbeat_seconds.is_some()
                    || self.window_size.is_some()))
        {
            return Err(Error::Invalid(
                "Sync requires collections or a partial request with parameters",
            ));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct CollectionRequest {
    pub sync_key: String,
    pub collection_id: String,
    /// Content-class tags for which this client handles ghosted fields.
    pub supported: Option<Vec<Element>>,
    pub deletes_as_moves: Option<bool>,
    pub get_changes: Option<bool>,
    pub window_size: Option<u32>,
    pub conversation_mode: Option<bool>,
    /// An uninterpreted child list for each of the zero to two Options elements.
    pub options: Vec<Vec<Element>>,
    pub commands: Vec<ClientCommand>,
}

impl CollectionRequest {
    /// Whether this request asks for server changes, including the default
    /// difference between collection initialization and subsequent requests.
    pub fn wants_changes(&self) -> bool {
        self.get_changes.unwrap_or(self.sync_key != "0")
    }

    fn decode(element: Element) -> Result<Self, Error> {
        let mut fields = Fields::new(element, COLLECTION)?;
        let sync_key = fields.id(SYNC_KEY)?;
        let collection_id = fields.id(COLLECTION_ID)?;
        let supported = fields.subtree(SUPPORTED)?;
        let deletes_as_moves = fields.boolean(DELETES_AS_MOVES, true)?;
        let get_changes = fields.boolean(GET_CHANGES, true)?;
        let window_size = fields.unsigned(WINDOW_SIZE)?;
        let conversation_mode = fields.boolean(CONVERSATION_MODE, false)?;
        let mut options = Vec::new();
        while let Some(value) = fields.subtree(OPTIONS)? {
            options.push(value);
        }
        let commands = fields
            .take(AIRSYNC, COMMANDS)
            .map(|element| parse_list(element, COMMANDS, ClientCommand::decode, true))
            .transpose()?
            .unwrap_or_default();
        fields.finish()?;
        let collection = Self {
            sync_key,
            collection_id,
            supported,
            deletes_as_moves,
            get_changes,
            window_size,
            conversation_mode,
            options,
            commands,
        };
        collection.validate()?;
        Ok(collection)
    }

    fn encode(&self) -> Result<Element, Error> {
        self.validate()?;
        let mut fields = vec![
            id(SYNC_KEY, &self.sync_key)?,
            id(COLLECTION_ID, &self.collection_id)?,
        ];
        fields.extend(
            self.supported
                .as_ref()
                .map(|options| container(SUPPORTED, options.clone())),
        );
        fields.extend(
            self.deletes_as_moves
                .map(|value| flag(DELETES_AS_MOVES, value)),
        );
        fields.extend(self.get_changes.map(|value| flag(GET_CHANGES, value)));
        fields.extend(self.window_size.map(|value| number(WINDOW_SIZE, value)));
        fields.extend(
            self.conversation_mode
                .map(|value| flag(CONVERSATION_MODE, value)),
        );
        fields.extend(
            self.options
                .iter()
                .map(|options| container(OPTIONS, options.clone())),
        );
        add_list(&mut fields, COMMANDS, &self.commands, ClientCommand::encode)?;
        Ok(container(COLLECTION, fields))
    }

    fn validate(&self) -> Result<(), Error> {
        if self.sync_key == "0" && self.get_changes == Some(true) {
            return Err(Error::Invalid(
                "GetChanges is unsupported during collection initialization",
            ));
        }
        if self.options.len() > 2 {
            return Err(Error::Invalid(
                "a collection supports at most two Options elements",
            ));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ItemRef {
    pub server_id: String,
    /// Original UTC time of a recurring calendar instance in Compact DateTime.
    pub instance_id: Option<String>,
}

impl ItemRef {
    fn decode(fields: &mut Fields) -> Result<Self, Error> {
        let server_id = fields.id(SERVER_ID)?;
        let instance_id = fields
            .take(AIRSYNC_BASE, INSTANCE_ID)
            .map(read_text)
            .transpose()?;
        if let Some(value) = &instance_id {
            check_instance_id(value)?;
        }
        Ok(Self {
            server_id,
            instance_id,
        })
    }

    fn encode(&self) -> Result<Vec<Element>, Error> {
        let mut fields = vec![id(SERVER_ID, &self.server_id)?];
        if let Some(value) = &self.instance_id {
            check_instance_id(value)?;
            fields.push(text(AIRSYNC_BASE, INSTANCE_ID, value));
        }
        Ok(fields)
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ClientCommand {
    Add {
        class: Option<String>,
        client_id: String,
        data: Vec<Element>,
        send: bool,
    },
    Change {
        item: ItemRef,
        data: Vec<Element>,
        send: bool,
    },
    Delete {
        item: ItemRef,
    },
    Fetch {
        server_id: String,
    },
}

impl ClientCommand {
    fn decode(element: Element) -> Result<Self, Error> {
        let tag = element.tag;
        let mut fields = Fields::new(element, tag)?;
        let command = match tag {
            ADD => Self::Add {
                class: fields.class()?,
                client_id: fields.id(CLIENT_ID)?,
                data: fields.application_data()?,
                send: fields.marker(EMAIL2, SEND)?,
            },
            CHANGE => Self::Change {
                item: ItemRef::decode(&mut fields)?,
                data: fields.application_data()?,
                send: fields.marker(EMAIL2, SEND)?,
            },
            DELETE => Self::Delete {
                item: ItemRef::decode(&mut fields)?,
            },
            FETCH => Self::Fetch {
                server_id: fields.id(SERVER_ID)?,
            },
            _ => return Err(Error::Invalid("unknown client command")),
        };
        fields.finish()?;
        Ok(command)
    }

    fn encode(&self) -> Result<Element, Error> {
        let (tag, fields) = match self {
            Self::Add {
                class,
                client_id,
                data,
                send,
            } => {
                let mut fields = class_field(class.as_deref())?;
                fields.push(id(CLIENT_ID, client_id)?);
                fields.push(application_data(data)?);
                fields.extend(send.then(|| marker(EMAIL2, SEND)));
                (ADD, fields)
            }
            Self::Change { item, data, send } => {
                let mut fields = item.encode()?;
                fields.push(application_data(data)?);
                fields.extend(send.then(|| marker(EMAIL2, SEND)));
                (CHANGE, fields)
            }
            Self::Delete { item } => (DELETE, item.encode()?),
            Self::Fetch { server_id } => (FETCH, vec![id(SERVER_ID, server_id)?]),
        };
        Ok(container(tag, fields))
    }
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Response {
    pub status: Option<u16>,
    pub limit: Option<u32>,
    pub collections: Vec<CollectionResponse>,
}

impl Response {
    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        let mut fields = Fields::new(wbxml::decode(bytes)?, SYNC)?;
        let status = fields.take(AIRSYNC, STATUS).map(read_status).transpose()?;
        let limit = fields.unsigned(LIMIT)?;
        let collections = fields
            .take(AIRSYNC, COLLECTIONS)
            .map(|element| parse_list(element, COLLECTIONS, CollectionResponse::decode, false))
            .transpose()?;
        fields.finish()?;
        if limit.is_some() && collections.is_some() {
            return Err(Error::Invalid("Limit excludes Collections"));
        }
        let response = Self {
            status,
            limit,
            collections: collections.unwrap_or_default(),
        };
        response.validate()?;
        Ok(response)
    }

    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        self.validate()?;
        let mut fields = Vec::new();
        if let Some(value) = self.status {
            fields.push(status(value)?);
        }
        fields.extend(self.limit.map(|limit| number(LIMIT, limit)));
        add_list(
            &mut fields,
            COLLECTIONS,
            &self.collections,
            CollectionResponse::encode,
        )?;
        Ok(wbxml::encode(&container(SYNC, fields))?)
    }

    fn validate(&self) -> Result<(), Error> {
        if self.limit.is_some()
            && (!self.collections.is_empty()
                || !matches!(self.status, Some(INVALID_INTERVAL | TOO_MANY_COLLECTIONS)))
        {
            return Err(Error::Invalid(
                "Limit requires a limit status and excludes Collections",
            ));
        }
        Ok(())
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CollectionResponse {
    pub sync_key: String,
    pub collection_id: String,
    pub status: u16,
    pub more_available: bool,
    pub changes: Vec<ServerChange>,
    pub responses: Vec<CommandResponse>,
}

impl CollectionResponse {
    fn decode(element: Element) -> Result<Self, Error> {
        let mut fields = Fields::new(element, COLLECTION)?;
        // The response XSD allows these fields in any order. Move known
        // fields into schema-neutral order once, retaining duplicates for finish().
        fields
            .0
            .make_contiguous()
            .sort_by_key(|field| match field.tag {
                SYNC_KEY => 0,
                COLLECTION_ID => 1,
                STATUS => 2,
                COMMANDS => 3,
                RESPONSES => 4,
                MORE_AVAILABLE => 5,
                _ => 6,
            });
        let sync_key = fields.id(SYNC_KEY)?;
        let collection_id = fields.id(COLLECTION_ID)?;
        let status = fields.status()?;
        let changes = fields
            .take(AIRSYNC, COMMANDS)
            .map(|element| parse_list(element, COMMANDS, ServerChange::decode, true))
            .transpose()?
            .unwrap_or_default();
        let responses = fields
            .take(AIRSYNC, RESPONSES)
            .map(|element| parse_list(element, RESPONSES, CommandResponse::decode, false))
            .transpose()?
            .unwrap_or_default();
        let more_available = fields.marker(AIRSYNC, MORE_AVAILABLE)?;
        fields.finish()?;
        Ok(Self {
            sync_key,
            collection_id,
            status,
            more_available,
            changes,
            responses,
        })
    }

    fn encode(&self) -> Result<Element, Error> {
        let mut fields = vec![
            id(SYNC_KEY, &self.sync_key)?,
            id(COLLECTION_ID, &self.collection_id)?,
            status(self.status)?,
        ];
        add_list(&mut fields, COMMANDS, &self.changes, ServerChange::encode)?;
        add_list(
            &mut fields,
            RESPONSES,
            &self.responses,
            CommandResponse::encode,
        )?;
        fields.extend(self.more_available.then(|| marker(AIRSYNC, MORE_AVAILABLE)));
        Ok(container(COLLECTION, fields))
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ServerChange {
    Add {
        class: Option<String>,
        server_id: String,
        data: Vec<Element>,
    },
    Change {
        class: Option<String>,
        server_id: String,
        data: Vec<Element>,
    },
    Delete {
        class: Option<String>,
        server_id: String,
    },
    /// Item is out of the selected sync window, not necessarily deleted server-side.
    SoftDelete { server_id: String },
}

impl ServerChange {
    fn decode(element: Element) -> Result<Self, Error> {
        let tag = element.tag;
        let mut fields = Fields::new(element, tag)?;
        let operation = match tag {
            ADD => Self::Add {
                class: fields.class()?,
                server_id: fields.id(SERVER_ID)?,
                data: fields.application_data()?,
            },
            CHANGE => Self::Change {
                class: fields.class()?,
                server_id: fields.id(SERVER_ID)?,
                data: fields.application_data()?,
            },
            DELETE => Self::Delete {
                class: fields.class()?,
                server_id: fields.id(SERVER_ID)?,
            },
            SOFT_DELETE => Self::SoftDelete {
                server_id: fields.id(SERVER_ID)?,
            },
            _ => return Err(Error::Invalid("unknown server change")),
        };
        fields.finish()?;
        Ok(operation)
    }

    fn encode(&self) -> Result<Element, Error> {
        let (tag, fields) = match self {
            Self::Add {
                class,
                server_id,
                data,
            } => {
                let mut fields = class_field(class.as_deref())?;
                fields.push(id(SERVER_ID, server_id)?);
                fields.push(application_data(data)?);
                (ADD, fields)
            }
            Self::Change {
                class,
                server_id,
                data,
            } => {
                let mut fields = class_field(class.as_deref())?;
                fields.push(id(SERVER_ID, server_id)?);
                fields.push(application_data(data)?);
                (CHANGE, fields)
            }
            Self::Delete { class, server_id } => {
                let mut fields = class_field(class.as_deref())?;
                fields.push(id(SERVER_ID, server_id)?);
                (DELETE, fields)
            }
            Self::SoftDelete { server_id } => (SOFT_DELETE, vec![id(SERVER_ID, server_id)?]),
        };
        Ok(container(tag, fields))
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CommandResponse {
    Add {
        class: Option<String>,
        client_id: String,
        server_id: Option<String>,
        status: u16,
        data: Option<Vec<Element>>,
    },
    Change {
        class: Option<String>,
        item: ItemRef,
        status: u16,
        data: Option<Vec<Element>>,
    },
    Delete {
        item: ItemRef,
        status: u16,
    },
    Fetch {
        server_id: Option<String>,
        status: u16,
        data: Option<Vec<Element>>,
    },
}

impl CommandResponse {
    fn decode(element: Element) -> Result<Self, Error> {
        let tag = element.tag;
        let mut fields = Fields::new(element, tag)?;
        let response = match tag {
            ADD => Self::Add {
                class: fields.class()?,
                client_id: fields.id(CLIENT_ID)?,
                server_id: fields.optional_id(SERVER_ID)?,
                status: fields.status()?,
                data: fields.optional_application_data()?,
            },
            CHANGE => Self::Change {
                class: fields.class()?,
                item: ItemRef::decode(&mut fields)?,
                status: fields.status()?,
                data: fields.optional_application_data()?,
            },
            DELETE => Self::Delete {
                item: ItemRef::decode(&mut fields)?,
                status: fields.status()?,
            },
            FETCH => Self::Fetch {
                server_id: fields.optional_id(SERVER_ID)?,
                status: fields.status()?,
                data: fields.optional_application_data()?,
            },
            _ => return Err(Error::Invalid("unknown command response")),
        };
        fields.finish()?;
        response.validate()?;
        Ok(response)
    }

    fn encode(&self) -> Result<Element, Error> {
        self.validate()?;
        let (tag, mut fields, code, data) = match self {
            Self::Add {
                class,
                client_id,
                server_id,
                status,
                data,
            } => {
                let mut fields = class_field(class.as_deref())?;
                fields.push(id(CLIENT_ID, client_id)?);
                if let Some(value) = server_id {
                    fields.push(id(SERVER_ID, value)?);
                }
                (ADD, fields, *status, data.as_deref())
            }
            Self::Change {
                class,
                item,
                status,
                data,
            } => {
                let mut fields = class_field(class.as_deref())?;
                fields.extend(item.encode()?);
                (CHANGE, fields, *status, data.as_deref())
            }
            Self::Delete { item, status } => (DELETE, item.encode()?, *status, None),
            Self::Fetch {
                server_id,
                status,
                data,
            } => {
                let fields = server_id
                    .as_ref()
                    .map(|value| id(SERVER_ID, value))
                    .transpose()?
                    .into_iter()
                    .collect();
                (FETCH, fields, *status, data.as_deref())
            }
        };
        fields.push(status(code)?);
        if let Some(data) = data {
            fields.push(application_data(data)?);
        }
        Ok(container(tag, fields))
    }

    fn validate(&self) -> Result<(), Error> {
        match self {
            Self::Add {
                status: SUCCESS,
                server_id: None,
                ..
            } => Err(Error::Invalid("successful Add requires a ServerId")),
            Self::Fetch {
                status: SUCCESS,
                data: None,
                ..
            } => Err(Error::Invalid("successful Fetch requires ApplicationData")),
            _ => Ok(()),
        }
    }
}

struct Fields(VecDeque<Element>);

impl Fields {
    fn new(element: Element, tag: u8) -> Result<Self, Error> {
        if element.page != AIRSYNC || element.tag != tag {
            return Err(Error::Invalid("unexpected AirSync element"));
        }
        Ok(Self(elements(element)?.into()))
    }

    fn take(&mut self, page: u8, tag: u8) -> Option<Element> {
        if self
            .0
            .front()
            .is_some_and(|field| field.page == page && field.tag == tag)
        {
            self.0.pop_front()
        } else {
            None
        }
    }

    fn optional_id(&mut self, tag: u8) -> Result<Option<String>, Error> {
        self.take(AIRSYNC, tag)
            .map(|element| {
                let value = read_text(element)?;
                check_id(tag, &value)?;
                Ok(value)
            })
            .transpose()
    }

    fn id(&mut self, tag: u8) -> Result<String, Error> {
        self.optional_id(tag)?
            .ok_or(Error::Invalid("missing or misplaced required identifier"))
    }

    fn class(&mut self) -> Result<Option<String>, Error> {
        self.take(AIRSYNC, CLASS)
            .map(|element| {
                let value = read_text(element)?;
                check_class(&value)?;
                Ok(value)
            })
            .transpose()
    }

    fn subtree(&mut self, tag: u8) -> Result<Option<Vec<Element>>, Error> {
        self.take(AIRSYNC, tag).map(elements).transpose()
    }

    fn application_data(&mut self) -> Result<Vec<Element>, Error> {
        self.optional_application_data()?
            .ok_or(Error::Invalid("missing ApplicationData"))
    }

    fn optional_application_data(&mut self) -> Result<Option<Vec<Element>>, Error> {
        let data = self.subtree(APPLICATION_DATA)?;
        if data.as_ref().is_some_and(Vec::is_empty) {
            return Err(Error::Invalid("empty ApplicationData"));
        }
        Ok(data)
    }

    fn unsigned(&mut self, tag: u8) -> Result<Option<u32>, Error> {
        self.take(AIRSYNC, tag).map(read_number).transpose()
    }

    fn signed(&mut self, tag: u8) -> Result<Option<i64>, Error> {
        self.take(AIRSYNC, tag)
            .map(|element| {
                let value = read_text(element)?;
                if value
                    .strip_prefix('-')
                    .unwrap_or(&value)
                    .bytes()
                    .all(|byte| byte.is_ascii_digit())
                {
                    value
                        .parse()
                        .map_err(|_| Error::Invalid("integer out of range"))
                } else {
                    Err(Error::Invalid("expected a signed decimal integer"))
                }
            })
            .transpose()
    }

    fn status(&mut self) -> Result<u16, Error> {
        read_status(
            self.take(AIRSYNC, STATUS)
                .ok_or(Error::Invalid("missing Status"))?,
        )
    }

    fn marker(&mut self, page: u8, tag: u8) -> Result<bool, Error> {
        let Some(element) = self.take(page, tag) else {
            return Ok(false);
        };
        if !element.content.is_empty() {
            return Err(Error::Invalid("expected an empty marker element"));
        }
        Ok(true)
    }

    fn boolean(&mut self, tag: u8, empty_is_true: bool) -> Result<Option<bool>, Error> {
        self.take(AIRSYNC, tag)
            .map(|element| match read_text(element)?.as_str() {
                "0" => Ok(false),
                "1" => Ok(true),
                "" if empty_is_true => Ok(true),
                _ => Err(Error::Invalid("expected an ActiveSync boolean")),
            })
            .transpose()
    }

    fn finish(self) -> Result<(), Error> {
        if !self.0.is_empty() {
            return Err(Error::Invalid("unexpected, duplicated, or misplaced field"));
        }
        Ok(())
    }
}

fn elements(element: Element) -> Result<Vec<Element>, Error> {
    element
        .content
        .into_iter()
        .map(|content| match content {
            Content::Element(child) => Ok(child),
            _ => Err(Error::Invalid("expected child element")),
        })
        .collect()
}

fn parse_list<T>(
    container: Element,
    tag: u8,
    parse: impl FnMut(Element) -> Result<T, Error>,
    required_items: bool,
) -> Result<Vec<T>, Error> {
    let fields = Fields::new(container, tag)?;
    if required_items && fields.0.is_empty() {
        return Err(Error::Invalid("container requires at least one entry"));
    }
    fields.0.into_iter().map(parse).collect()
}

fn add_list<T>(
    fields: &mut Vec<Element>,
    tag: u8,
    items: &[T],
    encode: impl FnMut(&T) -> Result<Element, Error>,
) -> Result<(), Error> {
    if !items.is_empty() {
        fields.push(container(
            tag,
            items.iter().map(encode).collect::<Result<_, _>>()?,
        ));
    }
    Ok(())
}

fn check_interval(value: Option<i64>, min: u32, max: u32) -> Result<Option<u32>, Error> {
    value
        .map(|value| {
            if value < i64::from(min) {
                return Err(Error::IntervalLimit(min));
            }
            if value > i64::from(max) {
                return Err(Error::IntervalLimit(max));
            }
            Ok(value as u32)
        })
        .transpose()
}

fn check_instance_id(value: &str) -> Result<(), Error> {
    let Some((date, time)) = value.split_once('T') else {
        return Err(Error::Invalid("expected a Compact DateTime InstanceId"));
    };
    let Some(time) = time.strip_suffix('Z') else {
        return Err(Error::Invalid("expected a UTC InstanceId"));
    };
    if date.len() < 8
        || time.len() != 6
        || !date
            .bytes()
            .chain(time.bytes())
            .all(|byte| byte.is_ascii_digit())
    {
        return Err(Error::Invalid("expected a Compact DateTime InstanceId"));
    }
    for (part, upper) in [
        (&date.as_bytes()[date.len() - 4..date.len() - 2], b"12"),
        (&date.as_bytes()[date.len() - 2..], b"31"),
        (&time.as_bytes()[..2], b"23"),
        (&time.as_bytes()[2..4], b"59"),
        (&time.as_bytes()[4..], b"59"),
    ] {
        if part > upper {
            return Err(Error::Invalid(
                "Compact DateTime InstanceId component out of range",
            ));
        }
    }
    Ok(())
}

fn check_id(tag: u8, value: &str) -> Result<(), Error> {
    if value.is_empty() || value.contains('\0') || value.chars().count() > 64 {
        return Err(Error::Invalid(
            "IDs and synchronization keys require 1 to 64 characters",
        ));
    }
    if tag == CLIENT_ID && !value.bytes().all(|byte| byte.is_ascii_alphanumeric()) {
        return Err(Error::Invalid("ClientId accepts letters and digits"));
    }
    Ok(())
}

fn check_class(value: &str) -> Result<(), Error> {
    if !matches!(
        value,
        "Tasks" | "Email" | "Calendar" | "Contacts" | "SMS" | "Notes"
    ) {
        return Err(Error::Invalid("unknown item Class"));
    }
    Ok(())
}

fn class_field(value: Option<&str>) -> Result<Vec<Element>, Error> {
    let Some(value) = value else {
        return Ok(Vec::new());
    };
    check_class(value)?;
    Ok(vec![text(AIRSYNC, CLASS, value)])
}

fn container(tag: u8, children: Vec<Element>) -> Element {
    Element::new(
        AIRSYNC,
        tag,
        children.into_iter().map(Content::Element).collect(),
    )
}

fn application_data(children: &[Element]) -> Result<Element, Error> {
    if children.is_empty() {
        return Err(Error::Invalid("empty ApplicationData"));
    }
    Ok(container(APPLICATION_DATA, children.to_vec()))
}

fn marker(page: u8, tag: u8) -> Element {
    Element::new(page, tag, Vec::new())
}

fn text(page: u8, tag: u8, value: impl Into<String>) -> Element {
    Element::new(page, tag, vec![Content::Text(value.into())])
}

fn id(tag: u8, value: &str) -> Result<Element, Error> {
    check_id(tag, value)?;
    Ok(text(AIRSYNC, tag, value))
}

fn number(tag: u8, value: impl ToString) -> Element {
    text(AIRSYNC, tag, value.to_string())
}

fn flag(tag: u8, value: bool) -> Element {
    text(AIRSYNC, tag, if value { "1" } else { "0" })
}

fn status(value: u16) -> Result<Element, Error> {
    if value == 0 {
        return Err(Error::Invalid("status must be positive"));
    }
    Ok(number(STATUS, value))
}

fn read_status(element: Element) -> Result<u16, Error> {
    let status = read_number(element)?;
    if status == 0 {
        return Err(Error::Invalid("status must be positive"));
    }
    Ok(status)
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
        return Err(Error::Invalid("expected an unsigned decimal integer"));
    }
    value
        .parse()
        .map_err(|_| Error::Invalid("number out of range"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn initializes_collection_using_reference_airsync_tokens() {
        // Sync > Collections > Collection > SyncKey(0), CollectionId(2).
        let request_wire = [
            3, 1, 106, 0, 0x45, 0x5c, 0x4f, 0x4b, 3, b'0', 0, 1, 0x52, 3, b'2', 0, 1, 1, 1, 1,
        ];
        let request = Request {
            collections: vec![CollectionRequest {
                collection_id: "2".into(),
                sync_key: "0".into(),
                ..Default::default()
            }],
            ..Default::default()
        };
        assert_eq!(Request::decode(&request_wire).unwrap(), request);
        assert_eq!(request.encode().unwrap(), request_wire);
        assert!(!request.collections[0].wants_changes());

        // Server repeats the collection ID and supplies a new SyncKey and Status.
        let response_wire = [
            3, 1, 106, 0, 0x45, 0x5c, 0x4f, 0x4b, 3, b'8', 0, 1, 0x52, 3, b'2', 0, 1, 0x4e, 3,
            b'1', 0, 1, 1, 1, 1,
        ];
        let response = Response {
            collections: vec![CollectionResponse {
                sync_key: "8".into(),
                collection_id: "2".into(),
                status: SUCCESS,
                more_available: false,
                changes: vec![],
                responses: vec![],
            }],
            ..Default::default()
        };
        assert_eq!(Response::decode(&response_wire).unwrap(), response);
        assert_eq!(response.encode().unwrap(), response_wire);
    }

    #[test]
    fn preserves_mutations_and_cross_page_application_data() {
        let subject = text(2, 0x14, "Assunto");
        let data = vec![subject];
        let item = ItemRef {
            server_id: "42:3".into(),
            instance_id: Some("20261205T221145Z".into()),
        };
        let request = Request {
            collections: vec![CollectionRequest {
                collection_id: "42".into(),
                sync_key: "opaque".into(),
                get_changes: Some(true),
                window_size: Some(50),
                options: vec![vec![text(AIRSYNC, 0x18, "1")]],
                commands: vec![
                    ClientCommand::Add {
                        class: Some("Email".into()),
                        client_id: "request15".into(),
                        data: data.clone(),
                        send: true,
                    },
                    ClientCommand::Change {
                        item: item.clone(),
                        data: data.clone(),
                        send: false,
                    },
                    ClientCommand::Delete { item: item.clone() },
                    ClientCommand::Fetch {
                        server_id: "42:12".into(),
                    },
                ],
                ..Default::default()
            }],
            ..Default::default()
        };
        assert_eq!(
            Request::decode(&request.encode().unwrap()).unwrap(),
            request
        );
        let response = Response {
            collections: vec![CollectionResponse {
                sync_key: "next".into(),
                collection_id: "42".into(),
                status: SUCCESS,
                more_available: true,
                changes: vec![
                    ServerChange::SoftDelete {
                        server_id: "42:9".into(),
                    },
                    ServerChange::Add {
                        class: Some("Email".into()),
                        server_id: "42:70".into(),
                        data: data.clone(),
                    },
                ],
                responses: vec![
                    CommandResponse::Delete { item, status: 8 },
                    CommandResponse::Add {
                        class: None,
                        client_id: "request15".into(),
                        server_id: Some("42:8".into()),
                        status: SUCCESS,
                        data: None,
                    },
                    CommandResponse::Fetch {
                        server_id: Some("42:12".into()),
                        status: SUCCESS,
                        data: Some(data),
                    },
                ],
            }],
            ..Default::default()
        };
        assert_eq!(
            Response::decode(&response.encode().unwrap()).unwrap(),
            response
        );
    }

    #[test]
    fn enforces_initial_sync_and_partial_request_constraints() {
        let mut request = Request {
            collections: vec![CollectionRequest {
                collection_id: "folder".into(),
                sync_key: "0".into(),
                get_changes: Some(true),
                ..Default::default()
            }],
            ..Default::default()
        };
        assert!(request.encode().is_err());
        request.collections[0].get_changes = Some(false);
        assert!(request.encode().is_ok());

        assert!(
            Request {
                partial: true,
                ..Default::default()
            }
            .encode()
            .is_err()
        );
        let request = Request {
            partial: true,
            heartbeat_seconds: Some(2),
            ..Default::default()
        };
        assert!(matches!(request.encode(), Err(Error::IntervalLimit(60))));
        let wire = wbxml::encode(&container(
            SYNC,
            vec![number(WAIT, 100), marker(AIRSYNC, PARTIAL)],
        ))
        .unwrap();
        assert!(matches!(
            Request::decode(&wire),
            Err(Error::IntervalLimit(59))
        ));
        let response = Response {
            status: Some(INVALID_INTERVAL),
            limit: Some(59),
            ..Default::default()
        };
        assert_eq!(
            Response::decode(&response.encode().unwrap()).unwrap(),
            response
        );
    }

    #[test]
    fn rejects_wrong_code_pages_and_duplicate_collection_fields() {
        for fields in [
            vec![
                text(2, SYNC_KEY, "0"),
                text(AIRSYNC, COLLECTION_ID, "folder"),
            ],
            vec![
                text(AIRSYNC, SYNC_KEY, "0"),
                text(AIRSYNC, COLLECTION_ID, "folder"),
                text(AIRSYNC, COLLECTION_ID, "folder"),
            ],
        ] {
            let root = container(
                SYNC,
                vec![container(COLLECTIONS, vec![container(COLLECTION, fields)])],
            );
            assert!(Request::decode(&wbxml::encode(&root).unwrap()).is_err());
        }
    }
}
