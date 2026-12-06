//! Exchange ActiveSync 16.1 Provision messages (MS-ASPROV §3 and §6).
//! Device authorization and policy-key issuance belong to the caller.

use std::{fmt, num::NonZeroU32};

use crate::wbxml::{self, Content, Element};

const PROVISION_PAGE: u8 = 0x0e;
const SETTINGS_PAGE: u8 = 0x12;
const PROVISION: u8 = 0x05;
const POLICIES: u8 = 0x06;
const POLICY: u8 = 0x07;
const POLICY_TYPE_TAG: u8 = 0x08;
const POLICY_KEY: u8 = 0x09;
const DATA: u8 = 0x0a;
const STATUS: u8 = 0x0b;
const REMOTE_WIPE: u8 = 0x0c;
const EAS_PROVISION_DOC: u8 = 0x0d;
const ACCOUNT_ONLY_REMOTE_WIPE: u8 = 0x3b;
const SETTINGS_STATUS: u8 = 0x06;
const SET: u8 = 0x08;
const DEVICE_INFORMATION: u8 = 0x16;
const MODEL: u8 = 0x17;
const IMEI: u8 = 0x18;
const FRIENDLY_NAME: u8 = 0x19;
const OS: u8 = 0x1a;
const OS_LANGUAGE: u8 = 0x1b;
const PHONE_NUMBER: u8 = 0x1c;
const USER_AGENT: u8 = 0x20;
const ENABLE_OUTBOUND_SMS: u8 = 0x21;
const MOBILE_OPERATOR: u8 = 0x22;

pub const POLICY_TYPE: &str = "MS-EAS-Provisioning-WBXML";
pub const DEVICE_INFORMATION_REQUIRED: u8 = 165;
pub const MAX_REQUEST_BYTES: usize = 64 * 1024;
const MAX_DEVICE_FIELD_CHARS: usize = 1024;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Error {
    Wbxml(wbxml::Error),
    Invalid(&'static str),
    MissingDeviceInformation,
    InvalidTransportPolicyKey,
    RequestTooLarge,
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Wbxml(error) => write!(out, "Provision WBXML: {error}"),
            Self::Invalid(reason) => write!(out, "invalid Provision message ({reason})"),
            Self::MissingDeviceInformation => out.write_str("missing Provision DeviceInformation"),
            Self::InvalidTransportPolicyKey => {
                out.write_str("invalid Provision transport policy key")
            }
            Self::RequestTooLarge => out.write_str("Provision request exceeds its size limit"),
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

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Request {
    Initial {
        device: DeviceInformation,
        policy_type: String,
    },
    Acknowledge {
        temporary_policy_key: NonZeroU32,
        result: PolicyAcknowledgment,
        policy_type: String,
    },
    /// An empty WBXML Provision element asks for an already pending directive.
    WipeStatusQuery,
    /// Reports the result of a previously issued directive. A client cannot
    /// request a wipe by sending this acknowledgment.
    WipeAcknowledgment {
        scope: WipeScope,
        result: WipeAcknowledgment,
    },
}

impl Request {
    /// Encode an outbound policy negotiation request. Wipe receipts are
    /// deliberately handled separately from ordinary provisioning.
    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        let fields = match self {
            Self::Initial {
                device,
                policy_type,
            } => {
                validate_text(policy_type, 64, false)?;
                vec![
                    device.encode()?,
                    policy_request([provision_text(POLICY_TYPE_TAG, policy_type.as_str())]),
                ]
            }
            Self::Acknowledge {
                temporary_policy_key,
                result,
                policy_type,
            } => {
                validate_text(policy_type, 64, false)?;
                vec![policy_request([
                    provision_text(POLICY_TYPE_TAG, policy_type.as_str()),
                    provision_text(POLICY_KEY, temporary_policy_key.to_string()),
                    provision_text(STATUS, (*result as u8).to_string()),
                ])]
            }
            Self::WipeStatusQuery | Self::WipeAcknowledgment { .. } => {
                return Err(Error::Invalid("outbound wipe negotiation is unsupported"));
            }
        };
        Ok(wbxml::encode(&provision(PROVISION, fields))?)
    }

    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        if bytes.len() > MAX_REQUEST_BYTES {
            return Err(Error::RequestTooLarge);
        }
        let root = wbxml::decode(bytes)?;
        expect_tag(&root, PROVISION_PAGE, PROVISION)?;
        match elements(&root)?.as_slice() {
            [] => Ok(Self::WipeStatusQuery),
            [wipe] if matches!(wipe.tag, REMOTE_WIPE | ACCOUNT_ONLY_REMOTE_WIPE) => {
                Self::decode_wipe_acknowledgment(wipe)
            }
            [policies] => Self::decode_policy(policies, None),
            [device, policies] => {
                let device = DeviceInformation::decode(device)?;
                Self::decode_policy(policies, Some(device))
            }
            _ => Err(Error::Invalid("unexpected Provision children")),
        }
    }

    fn decode_policy(policies: &Element, device: Option<DeviceInformation>) -> Result<Self, Error> {
        let policy = only_child(policies, PROVISION_PAGE, POLICIES)?;
        expect_tag(policy, PROVISION_PAGE, POLICY)?;
        let fields = elements(policy)?;
        let types = [POLICY_TYPE_TAG, POLICY_KEY, STATUS];
        let [policy_type, key, status] = unique_fields(&fields, PROVISION_PAGE, types)?;
        let policy_type = scalar(required(policy_type)?, 64, false)?.to_owned();
        match (key, status, device) {
            (None, None, Some(device)) => Ok(Self::Initial {
                device,
                policy_type,
            }),
            (None, None, None) => Err(Error::MissingDeviceInformation),
            (Some(key), Some(status), None) => Ok(Self::Acknowledge {
                temporary_policy_key: number(key)?,
                result: PolicyAcknowledgment::decode(status)?,
                policy_type,
            }),
            _ => Err(Error::Invalid("conflicting policy request fields")),
        }
    }

    fn decode_wipe_acknowledgment(wipe: &Element) -> Result<Self, Error> {
        let status = only_child(wipe, PROVISION_PAGE, wipe.tag)?;
        expect_tag(status, PROVISION_PAGE, STATUS)?;
        let result = match number::<u8>(status)? {
            1 => WipeAcknowledgment::ReportedSuccess,
            2 => WipeAcknowledgment::ReportedFailure,
            _ => return Err(Error::Invalid("unknown wipe acknowledgment status")),
        };
        let scope = if wipe.tag == ACCOUNT_ONLY_REMOTE_WIPE {
            WipeScope::AccountOnly
        } else {
            WipeScope::WholeDevice
        };
        Ok(Self::WipeAcknowledgment { scope, result })
    }

    /// Checks the shape-specific value from X-MS-PolicyKey or the compact URI.
    /// A matching temporary key must also be verified against device state.
    pub fn validate_transport_key(&self, transport_key: Option<u32>) -> Result<(), Error> {
        let valid = match self {
            Self::Initial { .. } | Self::WipeStatusQuery => transport_key.unwrap_or(0) == 0,
            Self::Acknowledge {
                temporary_policy_key,
                ..
            } => transport_key == Some(temporary_policy_key.get()),
            // Acknowledgments can arrive after the device clears its policy
            // key. The caller must match the pending directive by device.
            Self::WipeAcknowledgment { .. } => true,
        };
        if valid {
            Ok(())
        } else {
            Err(Error::InvalidTransportPolicyKey)
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DeviceInformation {
    pub model: String,
    pub imei: Option<String>,
    pub friendly_name: Option<String>,
    pub os: Option<String>,
    pub os_language: Option<String>,
    pub phone_number: Option<String>,
    pub user_agent: Option<String>,
    pub enable_outbound_sms: Option<bool>,
    pub mobile_operator: Option<String>,
}

impl DeviceInformation {
    pub fn new(model: impl Into<String>) -> Self {
        Self {
            model: model.into(),
            imei: None,
            friendly_name: None,
            os: None,
            os_language: None,
            phone_number: None,
            user_agent: None,
            enable_outbound_sms: None,
            mobile_operator: None,
        }
    }

    fn encode(&self) -> Result<Element, Error> {
        validate_text(&self.model, MAX_DEVICE_FIELD_CHARS, false)?;
        let mut fields = vec![text(SETTINGS_PAGE, MODEL, self.model.as_str())];
        let sms = self
            .enable_outbound_sms
            .map(|enabled| u8::from(enabled).to_string());
        for (tag, value) in [
            (IMEI, self.imei.as_deref()),
            (FRIENDLY_NAME, self.friendly_name.as_deref()),
            (OS, self.os.as_deref()),
            (OS_LANGUAGE, self.os_language.as_deref()),
            (PHONE_NUMBER, self.phone_number.as_deref()),
            (USER_AGENT, self.user_agent.as_deref()),
            (ENABLE_OUTBOUND_SMS, sms.as_deref()),
            (MOBILE_OPERATOR, self.mobile_operator.as_deref()),
        ] {
            if let Some(value) = value {
                validate_text(value, MAX_DEVICE_FIELD_CHARS, true)?;
                fields.push(text(SETTINGS_PAGE, tag, value));
            }
        }
        Ok(container(
            SETTINGS_PAGE,
            DEVICE_INFORMATION,
            [container(SETTINGS_PAGE, SET, fields)],
        ))
    }

    fn decode(device: &Element) -> Result<Self, Error> {
        let set = only_child(device, SETTINGS_PAGE, DEVICE_INFORMATION)?;
        expect_tag(set, SETTINGS_PAGE, SET)?;
        let fields = elements(set)?;
        let tags = [
            MODEL,
            IMEI,
            FRIENDLY_NAME,
            OS,
            OS_LANGUAGE,
            PHONE_NUMBER,
            USER_AGENT,
            ENABLE_OUTBOUND_SMS,
            MOBILE_OPERATOR,
        ];
        let [
            model,
            imei,
            friendly_name,
            os,
            os_language,
            phone_number,
            user_agent,
            sms,
            operator,
        ] = unique_fields(&fields, SETTINGS_PAGE, tags)?;
        let model = model.ok_or(Error::MissingDeviceInformation)?;
        let optional_text = |field: Option<&Element>| {
            field
                .map(|value| scalar(value, MAX_DEVICE_FIELD_CHARS, true).map(str::to_owned))
                .transpose()
        };
        Ok(Self {
            model: scalar(model, MAX_DEVICE_FIELD_CHARS, false)?.to_owned(),
            imei: optional_text(imei)?,
            friendly_name: optional_text(friendly_name)?,
            os: optional_text(os)?,
            os_language: optional_text(os_language)?,
            phone_number: optional_text(phone_number)?,
            user_agent: optional_text(user_agent)?,
            enable_outbound_sms: sms
                .map(|field| match number::<u8>(field)? {
                    0 => Ok(false),
                    1 => Ok(true),
                    _ => Err(Error::Invalid("invalid EnableOutboundSMS value")),
                })
                .transpose()?,
            mobile_operator: optional_text(operator)?,
        })
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum PolicyAcknowledgment {
    Applied = 1,
    PartiallyApplied = 2,
    NotApplied = 3,
    ExternallyManaged = 4,
}

impl PolicyAcknowledgment {
    fn decode(status: &Element) -> Result<Self, Error> {
        match number::<u8>(status)? {
            1 => Ok(Self::Applied),
            2 => Ok(Self::PartiallyApplied),
            3 => Ok(Self::NotApplied),
            4 => Ok(Self::ExternallyManaged),
            _ => Err(Error::Invalid("unknown policy acknowledgment status")),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WipeScope {
    WholeDevice,
    AccountOnly,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WipeAcknowledgment {
    ReportedSuccess,
    ReportedFailure,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum DeviceStatus {
    Accepted = 1,
    ProtocolError = 2,
    InvalidArguments = 5,
    ConflictingArguments = 6,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum PolicyRejection {
    NoPolicy = 2,
    UnknownPolicyType = 3,
    PolicyCorrupt = 4,
    PolicyKeyMismatch = 5,
}

/// Policy values supported by this serializer. An omitted setting imposes
/// no explicit requirement for that setting on the device.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PolicyDocument {
    pub device_password_enabled: Option<bool>,
    pub alphanumeric_device_password_required: Option<bool>,
    pub require_storage_card_encryption: Option<bool>,
    pub attachments_enabled: Option<bool>,
    pub min_device_password_length: Option<u8>,
    pub max_inactivity_seconds: Option<u32>,
    pub max_attachment_bytes: Option<u32>,
    pub require_device_encryption: Option<bool>,
    pub allow_html_email: Option<bool>,
}

impl PolicyDocument {
    fn encode(&self) -> Element {
        fn boolean(value: Option<bool>) -> Option<String> {
            value.map(|value| u8::from(value).to_string())
        }
        let fields = [
            (0x0e, boolean(self.device_password_enabled)),
            (0x0f, boolean(self.alphanumeric_device_password_required)),
            (0x10, boolean(self.require_storage_card_encryption)),
            (0x13, boolean(self.attachments_enabled)),
            (
                0x14,
                self.min_device_password_length
                    .map(|value| value.to_string()),
            ),
            (
                0x15,
                self.max_inactivity_seconds.map(|value| value.to_string()),
            ),
            (
                0x17,
                self.max_attachment_bytes.map(|value| value.to_string()),
            ),
            (0x1d, boolean(self.require_device_encryption)),
            (0x29, boolean(self.allow_html_email)),
        ];
        provision(
            EAS_PROVISION_DOC,
            fields
                .into_iter()
                .filter_map(|(tag, value)| value.map(|value| provision_text(tag, value))),
        )
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Response {
    InitialPolicy {
        temporary_policy_key: NonZeroU32,
        policy: PolicyDocument,
        device_status: DeviceStatus,
    },
    FinalPolicy {
        policy_key: NonZeroU32,
    },
    PolicyRejected {
        policy_type: String,
        status: PolicyRejection,
        device_status: Option<DeviceStatus>,
    },
    /// Command-level status, including a receipt for a verified pending wipe.
    Status(u8),
}

impl Response {
    pub fn encode(&self) -> Result<Vec<u8>, Error> {
        let mut fields = Vec::new();
        match self {
            Self::InitialPolicy {
                temporary_policy_key,
                policy,
                device_status,
            } => {
                fields.push(device_status_element(*device_status));
                fields.push(provision_text(STATUS, "1"));
                fields.push(policy_response(
                    POLICY_TYPE,
                    1,
                    Some(*temporary_policy_key),
                    Some(policy),
                ));
            }
            Self::FinalPolicy { policy_key } => {
                fields.push(provision_text(STATUS, "1"));
                fields.push(policy_response(POLICY_TYPE, 1, Some(*policy_key), None));
            }
            Self::PolicyRejected {
                policy_type,
                status,
                device_status,
            } => {
                validate_text(policy_type, 64, false)?;
                if let Some(device_status) = device_status {
                    fields.push(device_status_element(*device_status));
                }
                fields.push(provision_text(STATUS, "1"));
                fields.push(policy_response(policy_type, *status as u8, None, None));
            }
            Self::Status(0) => return Err(Error::Invalid("zero command status")),
            Self::Status(status) => fields.push(provision_text(STATUS, status.to_string())),
        }
        Ok(wbxml::encode(&provision(PROVISION, fields))?)
    }
}

/// A Provision response received from an upstream server. The policy key's
/// phase (temporary or final) is determined by the corresponding request.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ServerResponse {
    pub status: u8,
    pub device_status: Option<u8>,
    pub policy: Option<ServerPolicy>,
    pub wipe: Option<WipeScope>,
}

impl ServerResponse {
    pub fn decode(bytes: &[u8]) -> Result<Self, Error> {
        if bytes.len() > MAX_REQUEST_BYTES {
            return Err(Error::RequestTooLarge);
        }
        let root = wbxml::decode(bytes)?;
        expect_tag(&root, PROVISION_PAGE, PROVISION)?;
        let mut device_status = None;
        let mut status = None;
        let mut policy = None;
        let mut wipe = None;
        for field in elements(&root)? {
            match (field.page, field.tag) {
                (SETTINGS_PAGE, DEVICE_INFORMATION) if device_status.is_none() => {
                    let status = only_child(field, SETTINGS_PAGE, DEVICE_INFORMATION)?;
                    expect_tag(status, SETTINGS_PAGE, SETTINGS_STATUS)?;
                    device_status = Some(positive_status(status)?);
                }
                (PROVISION_PAGE, STATUS) if status.is_none() => {
                    status = Some(positive_status(field)?);
                }
                (PROVISION_PAGE, POLICIES) if policy.is_none() => {
                    let element = only_child(field, PROVISION_PAGE, POLICIES)?;
                    policy = Some(ServerPolicy::decode(element)?);
                }
                (PROVISION_PAGE, REMOTE_WIPE | ACCOUNT_ONLY_REMOTE_WIPE)
                    if wipe.is_none() && field.content.is_empty() =>
                {
                    wipe = Some(if field.tag == REMOTE_WIPE {
                        WipeScope::WholeDevice
                    } else {
                        WipeScope::AccountOnly
                    });
                }
                _ => return Err(Error::Invalid("unexpected Provision response field")),
            }
        }
        if wipe.is_some() && policy.is_some() {
            return Err(Error::Invalid("conflicting wipe and policy response"));
        }
        Ok(Self {
            status: required(status)?,
            device_status,
            policy,
            wipe,
        })
    }
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ServerPolicy {
    pub policy_type: String,
    pub status: u8,
    pub policy_key: Option<NonZeroU32>,
    pub document: Option<ServerPolicyDocument>,
}

impl ServerPolicy {
    fn decode(policy: &Element) -> Result<Self, Error> {
        expect_tag(policy, PROVISION_PAGE, POLICY)?;
        let fields = elements(policy)?;
        let tags = [POLICY_TYPE_TAG, STATUS, POLICY_KEY, DATA];
        let [policy_type, status, key, data] = unique_fields(&fields, PROVISION_PAGE, tags)?;
        let policy_type = scalar(required(policy_type)?, 64, false)?.to_owned();
        let status: u8 = positive_status(required(status)?)?;
        if status > 5 {
            return Err(Error::Invalid("unknown server policy status"));
        }
        let raw_policy_key = key.map(number::<u32>).transpose()?;
        let policy_key = raw_policy_key.and_then(NonZeroU32::new);
        let document = data
            .map(|data| {
                if policy_type != POLICY_TYPE || status != 1 || policy_key.is_none() {
                    return Err(Error::Invalid("unexpected server policy document"));
                }
                ServerPolicyDocument::decode(only_child(data, PROVISION_PAGE, DATA)?)
            })
            .transpose()?;
        if status == 1 && policy_key.is_none() {
            return Err(Error::Invalid(
                "successful Provision response has no policy key",
            ));
        }
        Ok(Self {
            policy_type,
            status,
            policy_key,
            document,
        })
    }
}

/// A validated EASProvisionDoc. Elements retain their WBXML names (page and
/// tag) and values so consumers can evaluate the full policy before accepting
/// it, including settings the local policy serializer does not expose.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ServerPolicyDocument {
    fields: Vec<Element>,
}

impl ServerPolicyDocument {
    pub fn fields(&self) -> &[Element] {
        &self.fields
    }

    fn decode(document: &Element) -> Result<Self, Error> {
        expect_tag(document, PROVISION_PAGE, EAS_PROVISION_DOC)?;
        let fields = elements(document)?;
        let mut seen = [false; 0x3b];
        for &field in &fields {
            if field.page != PROVISION_PAGE || !validate_policy_setting(field)? {
                return Err(Error::Invalid("unknown EASProvisionDoc setting"));
            }
            if std::mem::replace(&mut seen[usize::from(field.tag)], true) {
                return Err(Error::Invalid("duplicate EASProvisionDoc setting"));
            }
        }
        Ok(Self {
            fields: fields.into_iter().cloned().collect(),
        })
    }
}

fn validate_policy_setting(field: &Element) -> Result<bool, Error> {
    // MS-ASPROV §6.1 primitive types for the page-14 policy settings.
    match field.tag {
        0x0e..=0x11
        | 0x13
        | 0x18
        | 0x1b..=0x1f
        | 0x21..=0x23
        | 0x25..=0x27
        | 0x29
        | 0x2d..=0x2e
        | 0x32..=0x36 => {
            if !matches!(scalar(field, 5, false)?, "0" | "1" | "true" | "false") {
                return Err(Error::Invalid("policy setting is not a boolean"));
            }
        }
        0x14 | 0x16 if !field.content.is_empty() => {
            number::<u8>(field)?;
        }
        0x15 | 0x17 | 0x19 if !field.content.is_empty() => {
            number::<u32>(field)?;
        }
        0x14..=0x17 | 0x19 => {}
        0x1a | 0x28 | 0x2a => {
            number::<u32>(field)?;
        }
        0x20 | 0x24 => {
            number::<u8>(field)?;
        }
        0x2b..=0x2c | 0x2f..=0x31 => {
            let value = scalar(field, 64, false)?;
            let digits = value.strip_prefix(['-', '+']).unwrap_or(value);
            if digits.is_empty() || !digits.bytes().all(|byte| byte.is_ascii_digit()) {
                return Err(Error::Invalid("policy setting is not an integer"));
            }
        }
        0x37 | 0x39 => {
            let item_tag = field.tag + 1;
            for item in elements(field)? {
                expect_tag(item, PROVISION_PAGE, item_tag)?;
                scalar(item, MAX_DEVICE_FIELD_CHARS, false)?;
            }
        }
        _ => return Ok(false),
    }
    Ok(true)
}

fn policy_request(fields: impl IntoIterator<Item = Element>) -> Element {
    provision(POLICIES, [provision(POLICY, fields)])
}

fn policy_response(
    policy_type: &str,
    status: u8,
    key: Option<NonZeroU32>,
    policy: Option<&PolicyDocument>,
) -> Element {
    let mut fields = vec![
        provision_text(POLICY_TYPE_TAG, policy_type),
        provision_text(STATUS, status.to_string()),
    ];
    if let Some(key) = key {
        fields.push(provision_text(POLICY_KEY, key.to_string()));
    }
    if let Some(policy) = policy {
        fields.push(provision(DATA, [policy.encode()]));
    }
    provision(POLICIES, [provision(POLICY, fields)])
}

fn device_status_element(status: DeviceStatus) -> Element {
    container(
        SETTINGS_PAGE,
        DEVICE_INFORMATION,
        [text(
            SETTINGS_PAGE,
            SETTINGS_STATUS,
            (status as u8).to_string(),
        )],
    )
}

fn elements(element: &Element) -> Result<Vec<&Element>, Error> {
    element
        .content
        .iter()
        .map(|content| match content {
            Content::Element(child) => Ok(child),
            _ => Err(Error::Invalid("container contains scalar content")),
        })
        .collect()
}

fn only_child(element: &Element, page: u8, tag: u8) -> Result<&Element, Error> {
    expect_tag(element, page, tag)?;
    match element.content.as_slice() {
        [Content::Element(child)] => Ok(child),
        _ => Err(Error::Invalid("expected exactly one child")),
    }
}

fn expect_tag(element: &Element, page: u8, tag: u8) -> Result<(), Error> {
    if element.page == page && element.tag == tag {
        Ok(())
    } else {
        Err(Error::Invalid("unexpected element"))
    }
}

fn unique_fields<'a, const N: usize>(
    fields: &[&'a Element],
    page: u8,
    tags: [u8; N],
) -> Result<[Option<&'a Element>; N], Error> {
    let mut values = [None; N];
    for &field in fields {
        let index = tags
            .iter()
            .position(|&tag| field.page == page && field.tag == tag)
            .ok_or(Error::Invalid("unexpected field"))?;
        if values[index].replace(field).is_some() {
            return Err(Error::Invalid("duplicate field"));
        }
    }
    Ok(values)
}

fn required<T>(field: Option<T>) -> Result<T, Error> {
    field.ok_or(Error::Invalid("required field missing"))
}

fn scalar(element: &Element, max_chars: usize, allow_empty: bool) -> Result<&str, Error> {
    let value = match element.content.as_slice() {
        [] if allow_empty => "",
        [Content::Text(value)] => value,
        _ => return Err(Error::Invalid("field is not text")),
    };
    validate_text(value, max_chars, allow_empty)?;
    Ok(value)
}

fn validate_text(value: &str, max_chars: usize, allow_empty: bool) -> Result<(), Error> {
    if (!allow_empty && value.trim().is_empty())
        || value.chars().count() > max_chars
        || value.chars().any(char::is_control)
    {
        return Err(Error::Invalid("invalid text field"));
    }
    Ok(())
}

fn number<T: std::str::FromStr>(element: &Element) -> Result<T, Error> {
    let value = scalar(element, 64, false)?;
    if !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(Error::Invalid("expected a decimal number"));
    }
    value
        .parse()
        .map_err(|_| Error::Invalid("number out of range"))
}

fn positive_status(element: &Element) -> Result<u8, Error> {
    let status = number(element)?;
    if status == 0 {
        Err(Error::Invalid("zero server status"))
    } else {
        Ok(status)
    }
}

fn provision(tag: u8, fields: impl IntoIterator<Item = Element>) -> Element {
    container(PROVISION_PAGE, tag, fields)
}

fn container(page: u8, tag: u8, fields: impl IntoIterator<Item = Element>) -> Element {
    Element::new(
        page,
        tag,
        fields.into_iter().map(Content::Element).collect(),
    )
}

fn provision_text(tag: u8, value: impl Into<String>) -> Element {
    text(PROVISION_PAGE, tag, value)
}

fn text(page: u8, tag: u8, value: impl Into<String>) -> Element {
    Element::new(page, tag, vec![Content::Text(value.into())])
}

#[cfg(test)]
mod tests {
    use super::*;

    // Code-page transitions and child ordering match MS-ASPROV §6 and the
    // WBXML pages for Provision and Settings. Fixtures use synthetic IDs.
    const INITIAL: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x00\x12\x56\x48\x57\x03Test\x00\x01\x60\x03TestAgent\x00\x01\x61\x030\x00\x01\x01\x01\x00\x0e\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x01\x01\x01";
    const ACKNOWLEDGE: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x46\x47\x49\x037\x00\x01\x4b\x031\x00\x01\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x01\x01\x01";
    const OUTBOUND_ACKNOWLEDGE: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x49\x037\x00\x01\x4b\x031\x00\x01\x01\x01\x01";
    const INITIAL_RESPONSE: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x00\x12\x56\x46\x031\x00\x01\x01\x00\x0e\x4b\x031\x00\x01\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x4b\x031\x00\x01\x49\x037\x00\x01\x4a\x4d\x4e\x030\x00\x01\x53\x031\x00\x01\x01\x01\x01\x01\x01";
    const FINAL_RESPONSE: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x4b\x031\x00\x01\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x4b\x031\x00\x01\x49\x0319\x00\x01\x01\x01\x01";
    const WIPE_QUERY: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x05";
    const WIPE_DEVICE_ACK: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x4c\x4b\x031\x00\x01\x01\x01";
    const WIPE_ACCOUNT_ACK: &[u8] = b"\x03\x01\x6a\x00\x00\x0e\x45\x7b\x4b\x032\x00\x01\x01\x01";

    #[test]
    fn decodes_first_request_with_settings_device_information() {
        let request = Request::decode(INITIAL).unwrap();
        assert_eq!(request.validate_transport_key(None), Ok(()));
        assert_eq!(request.validate_transport_key(Some(0)), Ok(()));
        assert_eq!(
            request.validate_transport_key(Some(7)),
            Err(Error::InvalidTransportPolicyKey)
        );
        let Request::Initial {
            device,
            policy_type,
        } = request
        else {
            panic!("expected an initial Provision request");
        };
        assert_eq!(policy_type, POLICY_TYPE);
        assert_eq!(device.model, "Test");
        assert_eq!(device.user_agent.as_deref(), Some("TestAgent"));
        assert_eq!(device.enable_outbound_sms, Some(false));
    }

    #[test]
    fn decodes_policy_acknowledgment_and_checks_its_transport_key() {
        let request = Request::decode(ACKNOWLEDGE).unwrap();
        assert_eq!(
            request,
            Request::Acknowledge {
                temporary_policy_key: NonZeroU32::new(7).unwrap(),
                result: PolicyAcknowledgment::Applied,
                policy_type: POLICY_TYPE.to_owned(),
            }
        );
        assert_eq!(request.validate_transport_key(Some(7)), Ok(()));
        assert_eq!(
            request.validate_transport_key(Some(19)),
            Err(Error::InvalidTransportPolicyKey)
        );
        assert_eq!(
            request.validate_transport_key(None),
            Err(Error::InvalidTransportPolicyKey)
        );
    }

    #[test]
    fn encodes_outbound_policy_requests_in_schema_order() {
        let mut device = DeviceInformation::new("Test");
        device.user_agent = Some("TestAgent".into());
        device.enable_outbound_sms = Some(false);
        let first = Request::Initial {
            device,
            policy_type: POLICY_TYPE.to_owned(),
        };
        assert_eq!(first.encode().unwrap(), INITIAL);
        let acknowledge = Request::decode(ACKNOWLEDGE).unwrap();
        assert_eq!(acknowledge.encode().unwrap(), OUTBOUND_ACKNOWLEDGE);
        assert_eq!(Request::decode(OUTBOUND_ACKNOWLEDGE).unwrap(), acknowledge);
        assert!(Request::WipeStatusQuery.encode().is_err());
        assert!(Request::decode(WIPE_DEVICE_ACK).unwrap().encode().is_err());
    }

    #[test]
    fn decodes_upstream_policy_replies_and_separates_wipe_directives() {
        let first = ServerResponse::decode(INITIAL_RESPONSE).unwrap();
        assert_eq!(first.device_status, Some(1));
        assert_eq!(first.status, 1);
        assert_eq!(first.wipe, None);
        let policy = first.policy.unwrap();
        assert_eq!(policy.policy_type, POLICY_TYPE);
        assert_eq!(policy.status, 1);
        assert_eq!(policy.policy_key, NonZeroU32::new(7));
        assert_eq!(
            policy.document.unwrap().fields(),
            [provision_text(0x0e, "0"), provision_text(0x13, "1"),]
        );
        let final_reply = ServerResponse::decode(FINAL_RESPONSE).unwrap();
        assert_eq!(final_reply.device_status, None);
        let final_policy = final_reply.policy.unwrap();
        assert_eq!(final_policy.policy_key, NonZeroU32::new(19));
        assert_eq!(final_policy.document, None);

        for (tag, scope) in [
            (0x0c, WipeScope::WholeDevice),
            (0x3b, WipeScope::AccountOnly),
        ] {
            let mut directive = b"\x03\x01\x6a\x00\x00\x0e\x45\x4b\x031\x00\x01".to_vec();
            directive.extend([tag, 1]);
            let response = ServerResponse::decode(&directive).unwrap();
            assert_eq!(response.wipe, Some(scope));
            assert_eq!(response.policy, None);
        }
        assert!(ServerResponse::decode(WIPE_DEVICE_ACK).is_err());
    }

    #[test]
    fn rejects_upstream_reply_with_invalid_policy_data_or_conflicting_fields() {
        let parse = |fields: Vec<Element>| {
            let reply = provision(
                PROVISION,
                [
                    provision_text(STATUS, "1"),
                    policy_request([
                        provision_text(POLICY_TYPE_TAG, POLICY_TYPE),
                        provision_text(STATUS, "1"),
                        provision_text(POLICY_KEY, "7"),
                        provision(DATA, [provision(EAS_PROVISION_DOC, fields)]),
                    ]),
                ],
            );
            ServerResponse::decode(&wbxml::encode(&reply).unwrap())
        };
        assert!(parse(vec![provision_text(0x0e, "3")]).is_err());
        assert!(parse(vec![provision_text(0x0e, "1"), provision_text(0x0e, "0")]).is_err());
        assert!(parse(vec![provision(ACCOUNT_ONLY_REMOTE_WIPE, [])]).is_err());
        let mut mixed = FINAL_RESPONSE[..FINAL_RESPONSE.len() - 1].to_vec();
        mixed.extend([REMOTE_WIPE, 1]);
        assert!(ServerResponse::decode(&mixed).is_err());
        let approved = provision(0x39, [provision_text(0x3a, "example")]);
        let settings = vec![provision(0x17, []), provision_text(0x2b, "-1"), approved];
        let response = parse(settings.clone()).unwrap();
        assert_eq!(
            response.policy.unwrap().document.unwrap().fields(),
            &settings
        );
    }

    #[test]
    fn serializes_temporary_policy_and_final_policy_key() {
        let temporary = Response::InitialPolicy {
            temporary_policy_key: NonZeroU32::new(7).unwrap(),
            policy: PolicyDocument {
                device_password_enabled: Some(false),
                attachments_enabled: Some(true),
                ..PolicyDocument::default()
            },
            device_status: DeviceStatus::Accepted,
        };
        assert_eq!(temporary.encode().unwrap(), INITIAL_RESPONSE);
        let permanent = Response::FinalPolicy {
            policy_key: NonZeroU32::new(19).unwrap(),
        };
        assert_eq!(permanent.encode().unwrap(), FINAL_RESPONSE);
    }

    #[test]
    fn serializes_policy_rejection_without_a_key_or_policy_document() {
        let response = Response::PolicyRejected {
            policy_type: POLICY_TYPE.to_owned(),
            status: PolicyRejection::PolicyKeyMismatch,
            device_status: None,
        };
        assert_eq!(
            response.encode().unwrap(),
            b"\x03\x01\x6a\x00\x00\x0e\x45\x4b\x031\x00\x01\x46\x47\x48\x03MS-EAS-Provisioning-WBXML\x00\x01\x4b\x035\x00\x01\x01\x01\x01"
        );
    }

    #[test]
    fn requires_a_single_model_in_the_settings_namespace() {
        let parse = |fields: Vec<Element>| {
            let device = container(
                SETTINGS_PAGE,
                DEVICE_INFORMATION,
                [container(SETTINGS_PAGE, SET, fields)],
            );
            let policies = provision(
                POLICIES,
                [provision(
                    POLICY,
                    [provision_text(POLICY_TYPE_TAG, POLICY_TYPE)],
                )],
            );
            Request::decode(&wbxml::encode(&provision(PROVISION, [device, policies])).unwrap())
        };
        assert_eq!(parse(vec![]), Err(Error::MissingDeviceInformation));
        assert!(parse(vec![text(PROVISION_PAGE, MODEL, "Model")]).is_err());
        assert!(
            parse(vec![
                text(SETTINGS_PAGE, MODEL, "Model1"),
                text(SETTINGS_PAGE, MODEL, "Model2"),
            ])
            .is_err()
        );
        assert!(parse(vec![text(SETTINGS_PAGE, MODEL, "x".repeat(1025))]).is_err());
    }

    #[test]
    fn distinguishes_pending_wipe_query_and_acknowledgment_scopes() {
        assert_eq!(Request::decode(WIPE_QUERY), Ok(Request::WipeStatusQuery));
        assert_eq!(
            Request::decode(WIPE_DEVICE_ACK),
            Ok(Request::WipeAcknowledgment {
                scope: WipeScope::WholeDevice,
                result: WipeAcknowledgment::ReportedSuccess,
            })
        );
        assert_eq!(
            Request::decode(WIPE_ACCOUNT_ACK),
            Ok(Request::WipeAcknowledgment {
                scope: WipeScope::AccountOnly,
                result: WipeAcknowledgment::ReportedFailure,
            })
        );
        assert_eq!(
            Response::Status(1).encode().unwrap(),
            b"\x03\x01\x6a\x00\x00\x0e\x45\x4b\x031\x00\x01\x01"
        );
    }

    #[test]
    fn rejects_missing_or_duplicate_fields_invalid_status_and_empty_http_body() {
        fn request(fields: impl IntoIterator<Item = Element>) -> Result<Request, Error> {
            Request::decode(&wbxml::encode(&provision(PROVISION, fields)).unwrap())
        }
        fn policies(fields: impl IntoIterator<Item = Element>) -> Element {
            provision(POLICIES, [provision(POLICY, fields)])
        }
        assert_eq!(
            request([policies([provision_text(POLICY_TYPE_TAG, POLICY_TYPE)])]),
            Err(Error::MissingDeviceInformation)
        );
        for policy in [
            policies([
                provision_text(POLICY_TYPE_TAG, POLICY_TYPE),
                provision_text(STATUS, "1"),
            ]),
            policies([
                provision_text(POLICY_TYPE_TAG, POLICY_TYPE),
                provision_text(POLICY_KEY, "7"),
            ]),
            policies([
                provision_text(POLICY_TYPE_TAG, POLICY_TYPE),
                provision_text(POLICY_KEY, "0"),
                provision_text(STATUS, "1"),
            ]),
            policies([
                provision_text(POLICY_TYPE_TAG, POLICY_TYPE),
                provision_text(POLICY_KEY, "7"),
                provision_text(POLICY_KEY, "19"),
                provision_text(STATUS, "1"),
            ]),
            policies([
                provision_text(POLICY_TYPE_TAG, POLICY_TYPE),
                provision_text(POLICY_KEY, "7"),
                provision_text(STATUS, "5"),
            ]),
        ] {
            assert!(request([policy]).is_err());
        }
        assert!(request([provision(REMOTE_WIPE, [])]).is_err());
        assert!(
            request([
                provision(REMOTE_WIPE, [provision_text(STATUS, "1")]),
                provision(ACCOUNT_ONLY_REMOTE_WIPE, [provision_text(STATUS, "1")]),
            ])
            .is_err()
        );
        assert!(Request::decode(b"").is_err());
        assert_eq!(
            Request::decode(&vec![0; MAX_REQUEST_BYTES + 1]),
            Err(Error::RequestTooLarge)
        );
    }
}
