//! Capability discovery per MS-ASHTTP. Callers supply their implemented profiles.

use crate::query::{Command, ProtocolVersion};

pub const SERVICE_PATH: &str = "/Microsoft-Server-ActiveSync";
pub const WBXML_CONTENT_TYPE: &str = "application/vnd.ms-sync.wbxml";
pub const VERSIONS_HEADER: &str = "MS-ASProtocolVersions";
pub const COMMANDS_HEADER: &str = "MS-ASProtocolCommands";
const MAX_HEADER_BYTES: usize = 4096;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OptionsError {
    MissingVersions,
    MissingCommands,
    InvalidHeader,
}

impl std::fmt::Display for OptionsError {
    fn fmt(&self, out: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        out.write_str(match self {
            Self::MissingVersions => "ActiveSync OPTIONS omitted its protocol versions",
            Self::MissingCommands => "ActiveSync OPTIONS omitted its protocol commands",
            Self::InvalidHeader => "invalid ActiveSync capability header",
        })
    }
}

impl std::error::Error for OptionsError {}

/// Versions and commands a remote server advertised in its OPTIONS response.
#[derive(Debug, PartialEq, Eq)]
pub struct Capabilities {
    versions: Vec<ProtocolVersion>,
    commands: Vec<Command>,
}

/// Requirements for one workflow at a specific ActiveSync version. Supply
/// profiles in preference order to select among mutually supported versions.
#[derive(Debug, Clone, Copy)]
pub struct Profile<'a> {
    pub version: ProtocolVersion,
    pub required_commands: &'a [Command],
}

impl Capabilities {
    pub fn from_headers(
        versions: Option<&str>,
        commands: Option<&str>,
    ) -> Result<Self, OptionsError> {
        let versions = parse_list(versions.ok_or(OptionsError::MissingVersions)?, |token| {
            token.split_once('.').is_some_and(|(major, minor)| {
                !major.is_empty()
                    && major.bytes().all(|byte| byte.is_ascii_digit())
                    && !minor.is_empty()
                    && minor.bytes().all(|byte| byte.is_ascii_digit())
            })
        })?;
        let commands = parse_list(commands.ok_or(OptionsError::MissingCommands)?, |token| {
            token.bytes().all(|byte| byte.is_ascii_alphanumeric())
        })?;
        Ok(Self { versions, commands })
    }

    pub fn supports_command(&self, command: Command) -> bool {
        self.commands.contains(&command)
    }

    pub fn negotiate(&self, profiles: &[Profile<'_>]) -> Option<ProtocolVersion> {
        profiles
            .iter()
            .find(|profile| {
                self.versions.contains(&profile.version)
                    && profile
                        .required_commands
                        .iter()
                        .all(|command| self.supports_command(*command))
            })
            .map(|profile| profile.version)
    }
}

fn parse_list<T: std::str::FromStr + PartialEq>(
    value: &str,
    is_valid_token: impl Fn(&str) -> bool,
) -> Result<Vec<T>, OptionsError> {
    if value.len() > MAX_HEADER_BYTES {
        return Err(OptionsError::InvalidHeader);
    }
    let mut known = Vec::new();
    for token in value
        .split(',')
        .map(|token| token.trim_matches([' ', '\t']))
    {
        if token.is_empty() || !is_valid_token(token) {
            return Err(OptionsError::InvalidHeader);
        }
        // Older and future values may coexist with known capabilities.
        if let Ok(value) = token.parse()
            && !known.contains(&value)
        {
            known.push(value);
        }
    }
    Ok(known)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_first_profile_whose_commands_are_available() {
        let caps = Capabilities::from_headers(
            Some("1.0,14.1, 16.1, 17.0, 16.1"),
            Some("FolderSync, Sync, FutureCommand"),
        )
        .unwrap();
        let profiles = [
            Profile {
                version: "16.1".parse().unwrap(),
                required_commands: &[Command::FolderSync, Command::SendMail],
            },
            Profile {
                version: "14.1".parse().unwrap(),
                required_commands: &[Command::FolderSync, Command::Sync],
            },
        ];
        assert_eq!(caps.negotiate(&profiles), Some("14.1".parse().unwrap()));
        assert_eq!(caps.negotiate(&profiles[..1]), None);
    }

    #[test]
    fn rejects_incomplete_and_malformed_remote_advertisements() {
        assert_eq!(
            Capabilities::from_headers(None, Some("Sync")),
            Err(OptionsError::MissingVersions)
        );
        assert_eq!(
            Capabilities::from_headers(Some("16.1"), None),
            Err(OptionsError::MissingCommands)
        );
        assert_eq!(
            Capabilities::from_headers(Some("16.1,"), Some("Sync")),
            Err(OptionsError::InvalidHeader)
        );
        assert_eq!(
            Capabilities::from_headers(Some("16.1"), Some("Sync\r\nSendMail")),
            Err(OptionsError::InvalidHeader)
        );
    }
}
