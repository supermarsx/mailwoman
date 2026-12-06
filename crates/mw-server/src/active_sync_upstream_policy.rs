//! Admission for the headless ActiveSync mail transport's Provision policy.
//!
//! The transport exposes no removable device storage, hardware controls,
//! tethering, text messaging, or local Desktop ActiveSync. It does use the
//! host network, and Mailwoman exposes mail, attachments, and raw MIME. Sealed
//! account credentials do not establish device encryption or an OS lock.

use std::fmt;

use mw_activesync::{provision::ServerPolicyDocument, wbxml::Content};

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) struct UnsupportedPolicy(&'static str);

impl fmt::Display for UnsupportedPolicy {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            out,
            "ActiveSync cannot enforce Provision setting {}",
            self.0
        )
    }
}

impl std::error::Error for UnsupportedPolicy {}

/// Only acknowledge Applied when every setting is compatible with this client.
/// Provision response decoding validates types, token namespace and duplicates.
/// The tags below follow MS-ASWBXML §2.1.2.1.15 and the setting semantics follow
/// MS-ASPROV §2.2.2. New settings need an explicit compatibility decision.
pub(crate) fn check(document: &ServerPolicyDocument) -> Result<(), UnsupportedPolicy> {
    for field in document.fields() {
        let value = match field.content.as_slice() {
            [Content::Text(value)] => value.as_str(),
            _ => "",
        };
        let disabled = matches!(value, "0" | "false");
        let enabled = matches!(value, "1" | "true");
        let unsigned = || value.parse::<u32>().ok();
        let signed = || value.parse::<i32>().ok();
        let (name, compatible) = match field.tag {
            0x0e => ("DevicePasswordEnabled", disabled),
            // These only govern the device password, which this profile can
            // never require. A positive DevicePasswordEnabled fails above.
            0x0f => ("AlphanumericDevicePasswordRequired", true),
            0x14 => (
                "MinDevicePasswordLength",
                value.is_empty() || matches!(unsigned(), Some(1..=16)),
            ),
            0x16 => (
                "MaxDevicePasswordFailedAttempts",
                value.is_empty() || matches!(unsigned(), Some(4..=16)),
            ),
            0x18 => ("AllowSimpleDevicePassword", true),
            0x19 => ("DevicePasswordExpiration", true),
            0x1a => ("DevicePasswordHistory", true),
            0x20 => (
                "MinDevicePasswordComplexCharacters",
                matches!(unsigned(), Some(1..=4)),
            ),

            // Restrictions on removable storage or hardware absent from the
            // protocol client are satisfied intrinsically.
            0x10 => ("RequireStorageCardEncryption", true),
            0x1b => ("AllowStorageCard", true),
            0x1c => ("AllowCamera", true),
            0x22 => ("AllowTextMessaging", true),
            0x24 => ("AllowBluetooth", matches!(unsigned(), Some(0..=2))),
            0x25 => ("AllowIrDA", true),
            0x27 => ("AllowDesktopSync", true),
            0x35 => ("AllowRemoteDesktop", true),
            0x36 => ("AllowInternetSharing", true),

            0x11 => ("PasswordRecoveryEnabled", disabled),
            0x13 => ("AttachmentsEnabled", enabled),
            // MS-ASPROV §§2.2.2.30 and 2.2.2.36 distinguish an empty
            // unlimited value from a numeric limit. Only the lock setting
            // also has an explicit numeric unlimited range.
            0x15 => (
                "MaxInactivityTimeDeviceLock",
                value.is_empty() || unsigned().is_some_and(|seconds| seconds >= 9999),
            ),
            0x17 => ("MaxAttachmentSize", value.is_empty()),
            0x1d => ("RequireDeviceEncryption", disabled),
            0x1e => ("AllowUnsignedApplications", enabled),
            0x1f => ("AllowUnsignedInstallationPackages", enabled),
            0x21 => ("AllowWiFi", enabled),
            0x23 => ("AllowPOPIMAPEmail", enabled),
            0x26 => ("RequireManualSyncWhenRoaming", disabled),
            0x28 => ("MaxCalendarAgeFilter", unsigned() == Some(0)),
            0x29 => ("AllowHTMLEmail", enabled),
            0x2a => ("MaxEmailAgeFilter", unsigned() == Some(0)),
            0x2b => ("MaxEmailBodyTruncationSize", signed() == Some(-1)),
            0x2c => ("MaxEmailHTMLBodyTruncationSize", signed() == Some(-1)),
            0x2d => ("RequireSignedSMIMEMessages", disabled),
            0x2e => ("RequireEncryptedSMIMEMessages", disabled),
            // Raw MIME may carry signed or encrypted mail. The client cannot
            // guarantee a supplied algorithm or certificate restriction.
            0x2f => ("RequireSignedSMIMEAlgorithm", false),
            0x30 => ("RequireEncryptionSMIMEAlgorithm", false),
            0x31 => (
                "AllowSMIMEEncryptionAlgorithmNegotiation",
                signed() == Some(2),
            ),
            0x32 => ("AllowSMIMESoftCerts", enabled),
            0x33 => ("AllowBrowser", enabled),
            0x34 => ("AllowConsumerEmail", enabled),
            0x37 => ("UnapprovedInROMApplicationList", field.content.is_empty()),
            // An empty approved list also means no in-memory apps may run.
            0x39 => ("ApprovedApplicationList", false),
            _ => ("unknown setting", false),
        };
        if !compatible {
            return Err(UnsupportedPolicy(name));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use mw_activesync::{
        provision,
        wbxml::{self, Element},
    };

    fn fields(tag: u8, children: impl IntoIterator<Item = Element>) -> Element {
        Element::new(
            0x0e,
            tag,
            children.into_iter().map(Content::Element).collect(),
        )
    }

    fn setting(tag: u8, value: &str) -> Element {
        Element::new(0x0e, tag, vec![Content::Text(value.to_owned())])
    }

    fn document(settings: impl IntoIterator<Item = Element>) -> ServerPolicyDocument {
        let reply = fields(
            0x05,
            [
                setting(0x0b, "1"),
                fields(
                    0x06,
                    [fields(
                        0x07,
                        [
                            setting(0x08, provision::POLICY_TYPE),
                            setting(0x0b, "1"),
                            setting(0x09, "7"),
                            fields(0x0a, [fields(0x0d, settings)]),
                        ],
                    )],
                ),
            ],
        );
        provision::ServerResponse::decode(&wbxml::encode(&reply).unwrap())
            .unwrap()
            .policy
            .unwrap()
            .document
            .unwrap()
    }

    #[test]
    fn accepts_absent_or_permissive_settings_and_absent_hardware_restrictions() {
        assert_eq!(check(&document([])), Ok(()));
        assert_eq!(
            check(&document([
                setting(0x0e, "false"),
                setting(0x0f, "true"),
                setting(0x10, "1"),
                setting(0x13, "1"),
                setting(0x14, "4"),
                setting(0x15, "9999"),
                setting(0x16, "8"),
                fields(0x17, []),
                setting(0x1d, "0"),
                setting(0x20, "3"),
                setting(0x22, "0"),
                setting(0x24, "0"),
                setting(0x27, "0"),
                setting(0x28, "0"),
                setting(0x29, "true"),
                setting(0x2a, "0"),
                setting(0x2b, "-1"),
                setting(0x2c, "-1"),
                setting(0x31, "2"),
                fields(0x37, []),
            ])),
            Ok(())
        );
    }

    #[test]
    fn blocks_device_requirements_without_attestation_or_enforcement() {
        for (tag, value, name) in [
            (0x0e, "true", "DevicePasswordEnabled"),
            (0x11, "1", "PasswordRecoveryEnabled"),
            (0x15, "900", "MaxInactivityTimeDeviceLock"),
            (0x1d, "1", "RequireDeviceEncryption"),
            (0x1e, "0", "AllowUnsignedApplications"),
            (0x21, "0", "AllowWiFi"),
            (0x26, "1", "RequireManualSyncWhenRoaming"),
        ] {
            assert_eq!(
                check(&document([setting(tag, value)])),
                Err(UnsupportedPolicy(name))
            );
        }
        assert_eq!(
            check(&document([fields(0x39, [])])),
            Err(UnsupportedPolicy("ApprovedApplicationList"))
        );
    }

    #[test]
    fn blocks_restrictions_on_mail_and_raw_mime() {
        for (tag, value, name) in [
            (0x13, "false", "AttachmentsEnabled"),
            (0x17, "0", "MaxAttachmentSize"),
            (0x17, "5242880", "MaxAttachmentSize"),
            (0x29, "0", "AllowHTMLEmail"),
            (0x2a, "3", "MaxEmailAgeFilter"),
            (0x2b, "0", "MaxEmailBodyTruncationSize"),
            (0x2c, "128", "MaxEmailHTMLBodyTruncationSize"),
            (0x2d, "1", "RequireSignedSMIMEMessages"),
            (0x2e, "1", "RequireEncryptedSMIMEMessages"),
            (0x2f, "0", "RequireSignedSMIMEAlgorithm"),
            (0x30, "0", "RequireEncryptionSMIMEAlgorithm"),
            (0x31, "0", "AllowSMIMEEncryptionAlgorithmNegotiation"),
            (0x32, "0", "AllowSMIMESoftCerts"),
        ] {
            assert_eq!(
                check(&document([setting(tag, value)])),
                Err(UnsupportedPolicy(name))
            );
        }
    }
}
