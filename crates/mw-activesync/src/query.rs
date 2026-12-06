//! Exchange ActiveSync POST query forms defined by MS-ASHTTP section 2.2.1.1.1.
//!
//! Parsing recognizes wire syntax. The HTTP handler still selects supported
//! versions and commands, authenticates the request and checks device policy.

use base64::{Engine as _, engine::general_purpose};
use std::{fmt, str::FromStr};

const MAX_QUERY_BYTES: usize = 8192;

#[derive(Clone, Copy, Debug, Eq, PartialEq, Hash)]
pub enum ProtocolVersion {
    V2_5,
    V12_0,
    V12_1,
    V14_0,
    V14_1,
    V16_0,
    V16_1,
}

impl ProtocolVersion {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::V2_5 => "2.5",
            Self::V12_0 => "12.0",
            Self::V12_1 => "12.1",
            Self::V14_0 => "14.0",
            Self::V14_1 => "14.1",
            Self::V16_0 => "16.0",
            Self::V16_1 => "16.1",
        }
    }

    fn from_compact(value: u8) -> Result<Self, QueryError> {
        match value {
            121 => Ok(Self::V12_1),
            140 => Ok(Self::V14_0),
            141 => Ok(Self::V14_1),
            160 => Ok(Self::V16_0),
            161 => Ok(Self::V16_1),
            _ => Err(QueryError::Version),
        }
    }
}

impl FromStr for ProtocolVersion {
    type Err = QueryError;

    fn from_str(value: &str) -> Result<Self, QueryError> {
        match value {
            "2.5" => Ok(Self::V2_5),
            "12.0" => Ok(Self::V12_0),
            "12.1" => Ok(Self::V12_1),
            "14.0" => Ok(Self::V14_0),
            "14.1" => Ok(Self::V14_1),
            "16.0" => Ok(Self::V16_0),
            "16.1" => Ok(Self::V16_1),
            _ => Err(QueryError::Version),
        }
    }
}

macro_rules! commands {
    ($($name:ident => $compact:expr),+ $(,)?) => {
        #[derive(Clone, Copy, Debug, Eq, PartialEq, Hash)]
        pub enum Command { $($name),+ }

        impl Command {
            const KNOWN: &[(Command, Option<u8>)] = &[$((Self::$name, $compact)),+];

            pub const fn as_str(self) -> &'static str {
                match self { $(Self::$name => stringify!($name)),+ }
            }

            fn from_compact(code: u8) -> Result<Self, QueryError> {
                Self::KNOWN.iter()
                    .find_map(|&(command, compact)| (compact == Some(code)).then_some(command))
                    .ok_or(QueryError::Command)
            }
        }

        impl FromStr for Command {
            type Err = QueryError;

            fn from_str(value: &str) -> Result<Self, QueryError> {
                Self::KNOWN.iter().map(|&(command, _)| command)
                    .find(|command| command.as_str().eq_ignore_ascii_case(value))
                    .ok_or(QueryError::Command)
            }
        }
    };
}

// MS-ASHTTP 2.2.1.1.1.2 leaves compact codes 5 through 8 unassigned.
commands! {
    Sync => Some(0),
    SendMail => Some(1),
    SmartForward => Some(2),
    SmartReply => Some(3),
    GetAttachment => Some(4),
    GetHierarchy => None,
    CreateCollection => None,
    DeleteCollection => None,
    MoveCollection => None,
    FolderSync => Some(9),
    FolderCreate => Some(10),
    FolderDelete => Some(11),
    FolderUpdate => Some(12),
    MoveItems => Some(13),
    GetItemEstimate => Some(14),
    MeetingResponse => Some(15),
    Search => Some(16),
    Settings => Some(17),
    Ping => Some(18),
    ItemOperations => Some(19),
    Provision => Some(20),
    ResolveRecipients => Some(21),
    ValidateCert => Some(22),
    Find => Some(23),
}

#[derive(Default, Debug, Eq, PartialEq)]
pub struct CommandParameters {
    pub attachment_name: Option<String>,
    pub collection_id: Option<String>,
    pub item_id: Option<String>,
    pub long_id: Option<String>,
    pub occurrence: Option<String>,
    pub save_in_sent: bool,
    pub accept_multipart: bool,
}

#[derive(Debug, Eq, PartialEq)]
pub struct RequestQuery {
    pub version: ProtocolVersion,
    pub command: Command,
    /// Optional client-supplied label in compact form. Never an auth credential.
    pub user: Option<String>,
    /// Alphanumeric for textual IDs, or prefixed hexadecimal for binary GUIDs.
    pub device_id: String,
    pub device_type: String,
    pub policy_key: Option<u32>,
    pub locale: Option<u16>,
    pub parameters: CommandParameters,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum QueryError {
    Size,
    Encoding,
    Version,
    Command,
    Device,
    PolicyKey,
    Parameter,
}

impl fmt::Display for QueryError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(match self {
            Self::Size => "invalid ActiveSync query length",
            Self::Encoding => "invalid ActiveSync query encoding",
            Self::Version => "invalid ActiveSync protocol version",
            Self::Command => "invalid ActiveSync command",
            Self::Device => "invalid ActiveSync device fields",
            Self::PolicyKey => "invalid ActiveSync policy key",
            Self::Parameter => "invalid ActiveSync query parameter",
        })
    }
}

impl std::error::Error for QueryError {}

impl RequestQuery {
    /// Accepts the URI query without the leading question mark, plus the
    /// optional MS-ASProtocolVersion and X-MS-PolicyKey HTTP header values.
    pub fn parse(
        raw_query: &str,
        version_header: Option<&str>,
        policy_key_header: Option<&str>,
    ) -> Result<Self, QueryError> {
        if raw_query.is_empty() || raw_query.len() > MAX_QUERY_BYTES {
            return Err(QueryError::Size);
        }
        let version = version_header.map(str::parse).transpose()?;
        let policy_key = policy_key_header.map(parse_policy_key).transpose()?;
        if raw_query.contains('&') {
            return Self::parse_plain(raw_query, version.ok_or(QueryError::Version)?, policy_key);
        }
        Self::parse_compact(raw_query, version, policy_key)
    }

    fn parse_plain(
        query: &str,
        version: ProtocolVersion,
        policy_key: Option<u32>,
    ) -> Result<Self, QueryError> {
        let mut fields = query.split('&');
        let command = plain_field(&mut fields, "Cmd")?.parse()?;
        let user = plain_field(&mut fields, "User")?;
        let device_id = plain_field(&mut fields, "DeviceId")?;
        if !valid_text_device_id(device_id.as_bytes()) {
            return Err(QueryError::Device);
        }
        let device_type = plain_field(&mut fields, "DeviceType")?;
        let mut parameters = CommandParameters::default();
        let mut saw_save_in_sent = false;
        for field in fields {
            let (name, value) = split_field(field)?;
            let value = visible_text(&percent_decode(value)?, QueryError::Parameter)?;
            if name.eq_ignore_ascii_case("SaveInSent") {
                if saw_save_in_sent || !command_uses_sent_items(command) {
                    return Err(QueryError::Parameter);
                }
                saw_save_in_sent = true;
                parameters.save_in_sent = match value.as_str() {
                    "T" => true,
                    "F" => false,
                    _ => return Err(QueryError::Parameter),
                };
            } else {
                parameters.set_named(command, name, value)?;
            }
        }
        Ok(Self {
            version,
            command,
            user: Some(user),
            device_id,
            device_type,
            policy_key,
            locale: None,
            parameters,
        })
    }

    fn parse_compact(
        query: &str,
        version_header: Option<ProtocolVersion>,
        policy_key_header: Option<u32>,
    ) -> Result<Self, QueryError> {
        let query = percent_decode(query)?;
        let bytes = general_purpose::STANDARD
            .decode(&query)
            .or_else(|_| general_purpose::STANDARD_NO_PAD.decode(&query))
            .map_err(|_| QueryError::Encoding)?;
        let mut fields = CompactFields(&bytes);
        let version = ProtocolVersion::from_compact(fields.byte()?)?;
        if version_header.is_some_and(|header| version != header) {
            return Err(QueryError::Version);
        }
        let command = Command::from_compact(fields.byte()?)?;
        let locale = u16::from_le_bytes(fields.fixed()?);
        let raw_id = fields.counted()?;
        let device_id = if valid_text_device_id(raw_id) {
            visible_text(raw_id, QueryError::Device)?
        } else if raw_id.len() == 16 {
            use fmt::Write as _;
            let mut id = String::with_capacity(37);
            id.push_str("guid-");
            for byte in raw_id {
                write!(id, "{byte:02x}").expect("writing to a String");
            }
            id
        } else {
            return Err(QueryError::Device);
        };
        let policy_key = match fields.byte()? {
            0 => None,
            4 => Some(u32::from_le_bytes(fields.fixed()?)),
            _ => return Err(QueryError::PolicyKey),
        };
        if policy_key
            .zip(policy_key_header)
            .is_some_and(|(key, header)| key != header)
        {
            return Err(QueryError::PolicyKey);
        }
        let device_type = visible_text(fields.counted()?, QueryError::Device)?;
        let mut parameters = CommandParameters::default();
        let mut user = None;
        let mut saw_options = false;
        while !fields.0.is_empty() {
            let tag = fields.byte()?;
            let value = fields.counted()?;
            let name = match tag {
                0 => "AttachmentName",
                1 => "CollectionId",
                3 => "ItemId",
                4 => "LongId",
                6 => "Occurrence",
                7 if !saw_options => {
                    saw_options = true;
                    parameters.set_options(command, value)?;
                    continue;
                }
                8 if user.is_none() => {
                    user = Some(visible_text(value, QueryError::Parameter)?);
                    continue;
                }
                _ => return Err(QueryError::Parameter),
            };
            parameters.set_named(command, name, visible_text(value, QueryError::Parameter)?)?;
        }
        Ok(Self {
            version,
            command,
            user,
            device_id,
            device_type,
            policy_key: policy_key.or(policy_key_header),
            locale: Some(locale),
            parameters,
        })
    }
}

impl CommandParameters {
    fn set_named(&mut self, command: Command, name: &str, value: String) -> Result<(), QueryError> {
        let field = match name.to_ascii_lowercase().as_str() {
            "attachmentname" if command == Command::GetAttachment => &mut self.attachment_name,
            name if matches!(command, Command::SmartReply | Command::SmartForward) => match name {
                "collectionid" => &mut self.collection_id,
                "itemid" => &mut self.item_id,
                "longid" => &mut self.long_id,
                "occurrence" => &mut self.occurrence,
                _ => return Err(QueryError::Parameter),
            },
            _ => return Err(QueryError::Parameter),
        };
        if field.is_some() {
            return Err(QueryError::Parameter);
        }
        *field = Some(value);
        Ok(())
    }

    fn set_options(&mut self, command: Command, value: &[u8]) -> Result<(), QueryError> {
        let allowed = if command_uses_sent_items(command) {
            0x01
        } else if command == Command::ItemOperations {
            0x02
        } else {
            return Err(QueryError::Parameter);
        };
        let [flags] = value else {
            return Err(QueryError::Parameter);
        };
        if flags & !allowed != 0 {
            return Err(QueryError::Parameter);
        }
        self.save_in_sent = flags & 0x01 != 0;
        self.accept_multipart = flags & 0x02 != 0;
        Ok(())
    }
}

fn command_uses_sent_items(command: Command) -> bool {
    matches!(
        command,
        Command::SendMail | Command::SmartReply | Command::SmartForward
    )
}

fn valid_text_device_id(id: &[u8]) -> bool {
    (1..=32).contains(&id.len()) && id.iter().all(u8::is_ascii_alphanumeric)
}

fn parse_policy_key(value: &str) -> Result<u32, QueryError> {
    if value.is_empty() || !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(QueryError::PolicyKey);
    }
    value.parse().map_err(|_| QueryError::PolicyKey)
}

fn split_field(field: &str) -> Result<(&str, &str), QueryError> {
    let (name, value) = field.split_once('=').ok_or(QueryError::Parameter)?;
    if name.is_empty() || !name.bytes().all(|byte| byte.is_ascii_alphabetic()) {
        return Err(QueryError::Parameter);
    }
    Ok((name, value))
}

fn plain_field(
    fields: &mut std::str::Split<'_, char>,
    expected: &str,
) -> Result<String, QueryError> {
    let (name, value) = split_field(fields.next().ok_or(QueryError::Parameter)?)?;
    if !name.eq_ignore_ascii_case(expected) {
        return Err(QueryError::Parameter);
    }
    visible_text(&percent_decode(value)?, QueryError::Parameter)
}

fn visible_text(value: &[u8], error: QueryError) -> Result<String, QueryError> {
    if value.is_empty() || !value.iter().all(u8::is_ascii_graphic) {
        return Err(error);
    }
    String::from_utf8(value.to_vec()).map_err(|_| error)
}

/// URI percent escapes, keeping literal '+' for standard base64 and aliases.
fn percent_decode(value: &str) -> Result<Vec<u8>, QueryError> {
    let mut decoded = Vec::with_capacity(value.len());
    let mut bytes = value.bytes();
    while let Some(byte) = bytes.next() {
        if byte == b'%' {
            let hex = |byte: Option<u8>| {
                byte.and_then(|byte| char::from(byte).to_digit(16))
                    .map(|digit| digit as u8)
                    .ok_or(QueryError::Encoding)
            };
            decoded.push((hex(bytes.next())? << 4) | hex(bytes.next())?);
        } else {
            decoded.push(byte);
        }
    }
    Ok(decoded)
}

struct CompactFields<'a>(&'a [u8]);

impl<'a> CompactFields<'a> {
    fn take(&mut self, len: usize) -> Result<&'a [u8], QueryError> {
        let (value, rest) = self.0.split_at_checked(len).ok_or(QueryError::Encoding)?;
        self.0 = rest;
        Ok(value)
    }

    fn fixed<const N: usize>(&mut self) -> Result<[u8; N], QueryError> {
        self.take(N)?.try_into().map_err(|_| QueryError::Encoding)
    }

    fn byte(&mut self) -> Result<u8, QueryError> {
        Ok(self.fixed::<1>()?[0])
    }

    fn counted(&mut self) -> Result<&'a [u8], QueryError> {
        let len = usize::from(self.byte()?);
        self.take(len)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const PLAIN: &str = "Cmd=Sync&User=rmjones&DeviceId=v140Device&DeviceType=SmartPhone";
    const COMPACT: &str = "jAAJBAp2MTQwRGV2aWNlAApTbWFydFBob25l";

    fn compact(version: u8, command: u8, tags: &[u8]) -> String {
        let mut bytes = vec![version, command, 0x09, 0x04, 1, b'D', 4];
        bytes.extend(0x0123_4567u32.to_le_bytes());
        bytes.extend([2, b'S', b'P']);
        bytes.extend(tags);
        general_purpose::STANDARD.encode(bytes)
    }

    #[test]
    fn parses_both_forms_of_the_ms_ashttp_request_line_example() {
        let plain = RequestQuery::parse(PLAIN, Some("14.0"), None).unwrap();
        let compact = RequestQuery::parse(COMPACT, None, None).unwrap();
        assert_eq!(plain.version, ProtocolVersion::V14_0);
        assert_eq!(plain.version, compact.version);
        assert_eq!(plain.command, Command::Sync);
        assert_eq!(plain.command, compact.command);
        assert_eq!(plain.device_id, compact.device_id);
        assert_eq!(plain.device_type, compact.device_type);
        assert_eq!(plain.user.as_deref(), Some("rmjones"));
        assert_eq!(compact.user, None);
        assert_eq!(compact.locale, Some(0x0409));
    }

    #[test]
    fn parses_plain_parameters_and_preserves_a_literal_plus() {
        let raw = "Cmd=SmartReply&User=alice+sync%40example.org&DeviceId=DEVICE8&DeviceType=SP&CollectionId=folder%3A1&ItemId=item%3A2&SaveInSent=T";
        let request = RequestQuery::parse(raw, Some("12.0"), Some("867")).unwrap();
        assert_eq!(request.version, ProtocolVersion::V12_0);
        assert_eq!(request.command, Command::SmartReply);
        assert_eq!(request.user.as_deref(), Some("alice+sync@example.org"));
        assert_eq!(request.policy_key, Some(867));
        assert_eq!(
            request.parameters.collection_id.as_deref(),
            Some("folder:1")
        );
        assert_eq!(request.parameters.item_id.as_deref(), Some("item:2"));
        assert!(request.parameters.save_in_sent);
    }

    #[test]
    fn parses_compact_options_user_and_little_endian_policy_key() {
        let raw = compact(161, 19, &[7, 1, 0x02, 8, 4, b'u', b's', b'e', b'r']);
        let escaped = raw.replace('=', "%3D");
        let request = RequestQuery::parse(&escaped, Some("16.1"), Some("19088743")).unwrap();
        assert_eq!(request.version, ProtocolVersion::V16_1);
        assert_eq!(request.command, Command::ItemOperations);
        assert_eq!(request.device_type, "SP");
        assert_eq!(request.user.as_deref(), Some("user"));
        assert_eq!(request.policy_key, Some(0x0123_4567));
        assert_eq!(request.locale, Some(0x0409));
        assert!(request.parameters.accept_multipart);
        assert!(!request.parameters.save_in_sent);
    }

    #[test]
    fn compact_binary_guid_has_a_distinct_device_identifier() {
        let guid = [0xffu8; 16];
        let mut bytes = vec![161, 0, 0, 0, 16];
        bytes.extend(guid);
        bytes.extend([0, 1, b'S']);
        let raw = general_purpose::STANDARD_NO_PAD.encode(bytes);
        let request = RequestQuery::parse(&raw, None, None).unwrap();
        assert_eq!(request.device_id, "guid-ffffffffffffffffffffffffffffffff");
    }

    #[test]
    fn rejects_conflicting_headers_and_illegal_compact_versions() {
        assert_eq!(
            RequestQuery::parse(PLAIN, None, None),
            Err(QueryError::Version)
        );
        assert_eq!(
            RequestQuery::parse(COMPACT, Some("16.1"), None),
            Err(QueryError::Version)
        );
        let raw = compact(161, 0, &[]);
        assert_eq!(
            RequestQuery::parse(&raw, None, Some("0")),
            Err(QueryError::PolicyKey)
        );
        assert_eq!(
            RequestQuery::parse(&raw, None, Some("+19088743")),
            Err(QueryError::PolicyKey)
        );
        assert_eq!(
            RequestQuery::parse(&compact(120, 0, &[]), None, None),
            Err(QueryError::Version)
        );
        assert_eq!(
            RequestQuery::parse(&compact(161, 5, &[]), None, None),
            Err(QueryError::Command)
        );
    }

    #[test]
    fn refuses_duplicated_fields_invalid_devices_and_unknown_parameters() {
        let excessive = format!("Cmd=Sync&User=u&DeviceId={}&DeviceType=SP", "a".repeat(33));
        let invalid = [
            "Cmd=Sync&User=u&DeviceId=D&DeviceType=SP&DeviceId=Other",
            "Cmd=Sync&User=u&DeviceId=bad%2cdevice&DeviceType=SP",
            "Cmd=Sync&User=%ff&DeviceId=D&DeviceType=SP",
            "Cmd=Sync&User=u&DeviceId=D&DeviceType=SP%00",
            "Cmd=Sync&User=u&DeviceId=D&DeviceType=SP%",
            "Cmd=Sync&User=u&DeviceId=D&DeviceType=SP&SaveInSent=T",
            "Cmd=SendMail&User=u&DeviceId=D&DeviceType=SP&SaveInSent=T&SaveInSent=F",
            excessive.as_str(),
        ];
        for raw in invalid {
            assert!(RequestQuery::parse(raw, Some("16.1"), None).is_err());
        }
        for tags in [
            &[7, 1, 0x01][..],
            &[7, 1, 0x10],
            &[7, 2, 0x02],
            &[7, 1, 0x02, 7, 1, 0x02],
            &[9, 0],
        ] {
            assert!(RequestQuery::parse(&compact(161, 19, tags), None, None).is_err());
        }
    }

    #[test]
    fn rejects_inputs_that_exceed_bounds_or_truncate_compact_fields() {
        for len in 0..14 {
            let raw = compact(161, 0, &[]);
            let decoded = general_purpose::STANDARD.decode(raw).unwrap();
            let truncated = general_purpose::STANDARD.encode(&decoded[..len]);
            assert!(RequestQuery::parse(&truncated, None, None).is_err());
        }
        assert_eq!(
            RequestQuery::parse(&"a".repeat(MAX_QUERY_BYTES + 1), None, None),
            Err(QueryError::Size)
        );
    }
}
