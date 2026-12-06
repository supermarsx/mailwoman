//! ActiveSync 16.1 Settings UserInformation/Get (MS-ASCMD §§2.2.1.18, 6.39–6.40).
//! Supply accounts and addresses selected by the authenticated caller's scope.

use std::fmt;

use crate::wbxml::{self, Content, Element};

const PAGE: u8 = 0x12;
const SETTINGS: u8 = 0x05;
const STATUS: u8 = 0x06;
const GET: u8 = 0x07;
const USER_INFORMATION: u8 = 0x1d;
const EMAIL_ADDRESSES: u8 = 0x1e;
const SMTP_ADDRESS: u8 = 0x1f;
const PRIMARY_SMTP_ADDRESS: u8 = 0x23;
const ACCOUNTS: u8 = 0x24;
const ACCOUNT: u8 = 0x25;
const ACCOUNT_ID: u8 = 0x26;
const ACCOUNT_NAME: u8 = 0x27;
const USER_DISPLAY_NAME: u8 = 0x28;
const SEND_DISABLED: u8 = 0x29;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Error {
    Wbxml(wbxml::Error),
    Unsupported,
    Invalid(&'static str),
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Wbxml(error) => write!(out, "Settings WBXML: {error}"),
            Self::Unsupported => {
                out.write_str("unsupported ActiveSync Settings property or operation")
            }
            Self::Invalid(reason) => write!(out, "invalid Settings: {reason}"),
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

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Request {
    UserInformationGet,
}

impl Request {
    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        let mut properties = children(wbxml::decode(bytes)?, SETTINGS)?;
        let property = properties.next().transpose()?.ok_or(Error::Unsupported)?;
        if property.tag != USER_INFORMATION || properties.next().is_some() {
            return Err(Error::Unsupported);
        }
        let mut operations = children(property, USER_INFORMATION)?;
        let operation = operations.next().transpose()?.ok_or(Error::Unsupported)?;
        if operation.tag != GET || operations.next().is_some() {
            return Err(Error::Unsupported);
        }
        if !operation.content.is_empty() {
            return Err(Error::Invalid("UserInformation/Get must be empty"));
        }
        Ok(Self::UserInformationGet)
    }

    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        match self {
            Self::UserInformationGet => Ok(wbxml::encode(&container(
                SETTINGS,
                [container(USER_INFORMATION, [container(GET, [])])],
            ))?),
        }
    }
}

/// One mailbox identity exposed by Settings. The default account omits its
/// AccountId. Secondary accounts can have a protocol-visible AccountId.
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Account {
    pub account_id: Option<String>,
    pub account_name: Option<String>,
    pub display_name: Option<String>,
    pub primary_smtp_address: Option<String>,
    /// Alternate SMTP addresses, excluding a duplicate of the primary address.
    pub aliases: Vec<String>,
    pub send_disabled: Option<bool>,
}

impl Account {
    fn decode(element: Element) -> Result<Self, Error> {
        let [id, name, display, send, addresses] = unique_fields(
            element,
            ACCOUNT,
            [
                ACCOUNT_ID,
                ACCOUNT_NAME,
                USER_DISPLAY_NAME,
                SEND_DISABLED,
                EMAIL_ADDRESSES,
            ],
        )?;
        let (primary_smtp_address, aliases) = match addresses {
            Some(addresses) => decode_addresses(addresses)?,
            None => (None, Vec::new()),
        };
        Ok(Self {
            account_id: id.map(read_text).transpose()?,
            account_name: name.map(read_text).transpose()?,
            display_name: display.map(read_text).transpose()?,
            primary_smtp_address,
            aliases,
            send_disabled: send.map(read_bool).transpose()?,
        })
    }

    fn encode(&self) -> Result<Element, Error> {
        let mut fields = Vec::new();
        for (tag, value) in [
            (ACCOUNT_ID, self.account_id.as_deref()),
            (ACCOUNT_NAME, self.account_name.as_deref()),
            (USER_DISPLAY_NAME, self.display_name.as_deref()),
        ] {
            if let Some(value) = value {
                fields.push(text(tag, value));
            }
        }
        if let Some(disabled) = self.send_disabled {
            fields.push(text(SEND_DISABLED, if disabled { "1" } else { "0" }));
        }
        let primary = self.primary_smtp_address.as_deref();
        let mut addresses = Vec::new();
        let aliases = self
            .aliases
            .iter()
            .map(String::as_str)
            .filter(|address| Some(*address) != primary);
        for address in primary.into_iter().chain(aliases) {
            check_address(address)?;
            addresses.push(text(SMTP_ADDRESS, address));
        }
        if let Some(primary) = primary {
            addresses.push(text(PRIMARY_SMTP_ADDRESS, primary));
        }
        if !addresses.is_empty() {
            fields.push(container(EMAIL_ADDRESSES, addresses));
        }
        Ok(container(ACCOUNT, fields))
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Response {
    UserInformation(Vec<Account>),
    CommandError(u8),
    UserInformationError(u8),
}

impl Response {
    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        let (status, property) = status_with_payload(wbxml::decode(bytes)?, SETTINGS)?;
        if status != 1 {
            return match property {
                None if command_error(status) => Ok(Self::CommandError(status)),
                _ => Err(Error::Invalid("unexpected command status or payload")),
            };
        }
        let property = property.ok_or(Error::Invalid("missing UserInformation property"))?;
        if property.tag != USER_INFORMATION {
            return Err(Error::Unsupported);
        }
        let (status, get) = status_with_payload(property, USER_INFORMATION)?;
        if status != 1 {
            return match get {
                None if property_error(status) => Ok(Self::UserInformationError(status)),
                _ => Err(Error::Invalid(
                    "unexpected UserInformation status or payload",
                )),
            };
        }
        let get = get.ok_or(Error::Invalid("missing UserInformation/Get result"))?;
        let [accounts] = unique_fields(get, GET, [ACCOUNTS])?;
        let accounts = accounts.ok_or(Error::Invalid("missing Accounts"))?;
        let accounts: Vec<_> = children(accounts, ACCOUNTS)?
            .map(|child| Account::decode(child?))
            .collect::<Result<_, _>>()?;
        if accounts.is_empty() {
            return Err(Error::Invalid("missing Account"));
        }
        Ok(Self::UserInformation(accounts))
    }

    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        let fields = match self {
            Self::UserInformation(accounts) if !accounts.is_empty() => {
                let accounts = accounts
                    .iter()
                    .map(Account::encode)
                    .collect::<Result<Vec<_>, _>>()?;
                let get = container(GET, [container(ACCOUNTS, accounts)]);
                vec![status(1), container(USER_INFORMATION, [status(1), get])]
            }
            Self::CommandError(code) if command_error(*code) => vec![status(*code)],
            Self::UserInformationError(code) if property_error(*code) => {
                vec![status(1), container(USER_INFORMATION, [status(*code)])]
            }
            _ => return Err(Error::Invalid("missing accounts or invalid status")),
        };
        Ok(wbxml::encode(&container(SETTINGS, fields))?)
    }
}

fn decode_addresses(element: Element) -> Result<(Option<String>, Vec<String>), Error> {
    let mut primary = None;
    let mut aliases = Vec::new();
    for field in children(element, EMAIL_ADDRESSES)? {
        let field = field?;
        match field.tag {
            SMTP_ADDRESS if primary.is_none() => aliases.push(read_text(field)?),
            PRIMARY_SMTP_ADDRESS if primary.is_none() => primary = Some(read_text(field)?),
            _ => return Err(Error::Invalid("unexpected or repeated email address field")),
        }
    }
    for address in primary.iter().chain(&aliases) {
        check_address(address)?;
    }
    if let Some(primary) = &primary {
        aliases.retain(|address| address != primary);
    }
    Ok((primary, aliases))
}

fn check_address(value: &str) -> Result<(), Error> {
    if !value.chars().any(char::is_control)
        && value
            .rsplit_once('@')
            .is_some_and(|(local, domain)| !local.is_empty() && !domain.is_empty())
    {
        return Ok(());
    }
    Err(Error::Invalid("invalid SMTP address"))
}

fn command_error(status: u8) -> bool {
    matches!(status, 2..=7 | 100..=255)
}

fn property_error(status: u8) -> bool {
    matches!(status, 2 | 5 | 6 | 100..=255)
}

fn status(code: u8) -> Element {
    text(STATUS, code.to_string())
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
        _ => Err(Error::Invalid("expected a Settings child element")),
    }))
}

/// Fields whose XML schema uses xs:all are unordered but can only occur once.
fn unique_fields<const N: usize>(
    element: Element,
    tag: u8,
    allowed: [u8; N],
) -> Result<[Option<Element>; N], Error> {
    let mut fields = std::array::from_fn(|_| None);
    for field in children(element, tag)? {
        let field = field?;
        let index = allowed
            .iter()
            .position(|tag| *tag == field.tag)
            .ok_or(Error::Invalid("unexpected Settings field"))?;
        if fields[index].is_some() {
            return Err(Error::Invalid("duplicate Settings field"));
        }
        fields[index] = Some(field);
    }
    Ok(fields)
}

fn status_with_payload(element: Element, tag: u8) -> Result<(u8, Option<Element>), Error> {
    let mut fields = children(element, tag)?;
    let status = fields
        .next()
        .transpose()?
        .filter(|value| value.tag == STATUS)
        .ok_or(Error::Invalid("missing leading Settings status"))?;
    let status = read_text(status)?
        .trim()
        .parse()
        .map_err(|_| Error::Invalid("invalid Settings status"))?;
    let payload = fields.next().transpose()?;
    if fields.next().is_some() {
        return Err(Error::Unsupported);
    }
    Ok((status, payload))
}

fn read_text(element: Element) -> Result<String, Error> {
    let mut content = element.content.into_iter();
    match (content.next(), content.next()) {
        (None, None) => Ok(String::new()),
        (Some(Content::Text(value)), None) => Ok(value),
        _ => Err(Error::Invalid("expected inline text")),
    }
}

fn read_bool(element: Element) -> Result<bool, Error> {
    match read_text(element)?.as_str() {
        "1" => Ok(true),
        "0" => Ok(false),
        _ => Err(Error::Invalid("expected a numeric boolean")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn user_information_request_matches_the_specified_wbxml_tree() {
        let bytes = [3, 1, 106, 0, 0, 0x12, 0x45, 0x5d, 0x07, 1, 1];
        assert_eq!(
            Request::decode(&bytes).unwrap(),
            Request::UserInformationGet
        );
        assert_eq!(Request::UserInformationGet.encode().unwrap(), bytes);
    }

    #[test]
    fn scoped_default_identity_has_both_statuses_and_no_account_id() {
        let bytes = [
            3, 1, 106, 0, 0, 0x12, 0x45, 0x46, 3, b'1', 0, 1, 0x5d, 0x46, 3, b'1', 0, 1, 0x47,
            0x64, 0x65, 0x68, 3, b'A', 0, 1, 0x69, 3, b'1', 0, 1, 0x5e, 0x5f, 3, b'a', b'@', b'b',
            0, 1, 0x63, 3, b'a', b'@', b'b', 0, 1, 1, 1, 1, 1, 1, 1,
        ];
        let expected = Response::UserInformation(vec![Account {
            display_name: Some("A".into()),
            primary_smtp_address: Some("a@b".into()),
            send_disabled: Some(true),
            ..Account::default()
        }]);
        assert_eq!(Response::decode(&bytes).unwrap(), expected);
        assert_eq!(expected.encode().unwrap(), bytes);
    }

    #[test]
    fn alternate_accounts_and_property_failures_round_trip() {
        let alternate = Account {
            account_id: Some("secondary".into()),
            account_name: Some("Alternate".into()),
            aliases: vec!["hello@example.test".into(), "alias@example.test".into()],
            send_disabled: Some(false),
            ..Account::default()
        };
        for response in [
            Response::UserInformation(vec![alternate]),
            Response::CommandError(2),
            Response::UserInformationError(5),
        ] {
            assert_eq!(
                Response::decode(&response.encode().unwrap()).unwrap(),
                response
            );
        }
    }

    #[test]
    fn rejects_other_settings_and_success_with_a_malformed_identity() {
        let requests = [
            container(SETTINGS, [container(USER_INFORMATION, [container(8, [])])]),
            container(
                SETTINGS,
                [container(USER_INFORMATION, [text(GET, "unexpected")])],
            ),
            container(
                SETTINGS,
                [
                    container(USER_INFORMATION, [container(GET, [])]),
                    container(9, []),
                ],
            ),
        ];
        for request in requests {
            assert!(Request::decode(&wbxml::encode(&request).unwrap()).is_err());
        }
        let wrong_status_order = container(
            SETTINGS,
            [
                status(1),
                container(USER_INFORMATION, [container(GET, []), status(1)]),
            ],
        );
        assert!(Response::decode(&wbxml::encode(&wrong_status_order).unwrap()).is_err());
        assert!(Response::UserInformation(Vec::new()).encode().is_err());
        let malformed = Account {
            aliases: vec!["ordinary username".into()],
            ..Account::default()
        };
        assert!(Response::UserInformation(vec![malformed]).encode().is_err());
    }
}
