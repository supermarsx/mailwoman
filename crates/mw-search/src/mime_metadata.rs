use sha2::{Digest, Sha256};

pub(crate) const PREFIX: &str = "$mw:mime:";
pub(crate) const COVERAGE: &str = "$mw:mime:v1";

/// Searchable evidence found in locally retained message data.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum MimeMetadataQuery {
    Bcc(String),
    DeliveredTo(String),
    MessageId(String),
    Header { name: String, value: Option<String> },
    InlineImage,
    Encrypted,
    Youtube,
    Drive,
    Document,
    Spreadsheet,
    Presentation,
}

impl MimeMetadataQuery {
    /// The same canonical term is used when publishing and querying evidence.
    pub fn term(&self) -> Option<String> {
        let term = match self {
            Self::Bcc(value) => format!(
                "bcc:{}",
                normalize(value.trim().trim_matches(['<', '>']), 1024)?
            ),
            Self::DeliveredTo(value) => {
                let value = normalize(value.trim().trim_matches(['<', '>']), 1024)?;
                if !value.contains('@') || value.contains(' ') {
                    return None;
                }
                format!("delivered-to:{value}")
            }
            Self::MessageId(value) => {
                let value = normalize(value.trim().trim_matches(['<', '>']), 1024)?;
                if !value.contains('@') || value.contains(' ') {
                    return None;
                }
                format!("message-id:{value}")
            }
            Self::Header { name, value } => {
                if name.is_empty()
                    || name.len() > 128
                    || !name.bytes().all(|c| c.is_ascii_graphic() && c != b':')
                {
                    return None;
                }
                let name = name.to_ascii_lowercase();
                match value {
                    Some(value) => {
                        let value = normalize(value, 2048)?;
                        // Keep arbitrary header values out of the stored document.
                        let hash = hex::encode(Sha256::digest(value.as_bytes()));
                        format!("header-value:{name}:{hash}")
                    }
                    None => format!("header:{name}"),
                }
            }
            Self::InlineImage => "inline-image".into(),
            Self::Encrypted => "encrypted".into(),
            Self::Youtube => "youtube".into(),
            Self::Drive => "drive".into(),
            Self::Document => "document".into(),
            Self::Spreadsheet => "spreadsheet".into(),
            Self::Presentation => "presentation".into(),
        };
        Some(format!("{PREFIX}{term}"))
    }
}

fn normalize(value: &str, max_bytes: usize) -> Option<String> {
    if value.len() > max_bytes
        || value
            .chars()
            .any(|c| c.is_control() && !matches!(c, '\t' | '\r' | '\n'))
    {
        return None;
    }
    let value = value
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase();
    (!value.is_empty() && value.len() <= max_bytes).then_some(value)
}
