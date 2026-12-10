//! An administrator can narrow the From addresses offered for upstream submission.
use regex::{RegexSet, RegexSetBuilder};
use serde::Deserialize;
use serde_json::Value;
use std::borrow::Cow;
use std::collections::HashSet;
use std::sync::{Arc, LazyLock};

pub const KEY: &str = "mail.senderRestrictions";
const MAX_RULES: usize = 64;

static COMPILED: LazyLock<moka::sync::Cache<String, SenderRestrictions>> =
    LazyLock::new(|| moka::sync::Cache::new(128));

#[derive(Deserialize)]
#[serde(default, deny_unknown_fields)]
#[derive(Default)]
struct Rules {
    addresses: Vec<String>,
    domains: Vec<String>,
    patterns: Vec<String>,
}

#[derive(Clone)]
pub struct SenderRestrictions(Arc<Compiled>);

struct Compiled {
    addresses: HashSet<String>,
    domains: HashSet<String>,
    patterns: RegexSet,
}

impl SenderRestrictions {
    /// Settings are resolved afresh. Reuse an evaluator only for identical policy bytes.
    pub fn from_stored_json(raw: &str) -> Result<Self, String> {
        COMPILED
            .try_get_with(raw.to_owned(), || {
                let value = serde_json::from_str(raw)
                    .map_err(|_| "invalid sender restrictions".to_owned())?;
                Self::parse(&value)
            })
            .map_err(|error| error.as_ref().clone())
    }

    pub fn parse(value: &Value) -> Result<Self, String> {
        let Rules {
            addresses,
            domains,
            patterns,
        } = serde_json::from_value(value.clone())
            .map_err(|_| "expected an object with addresses, domains and patterns lists")?;
        if [&addresses, &domains, &patterns]
            .iter()
            .any(|rules| rules.len() > MAX_RULES)
        {
            return Err(format!("each list can contain at most {MAX_RULES} rules"));
        }
        let addresses = addresses
            .into_iter()
            .map(|address| {
                let Some((local, domain)) = address.rsplit_once('@') else {
                    return Err("addresses must be complete email addresses");
                };
                if address.len() > 254
                    || local.is_empty()
                    || local.len() > 64
                    || local.chars().any(|c| {
                        c.is_whitespace() || c.is_control() || "<>,;:@\"()[]\\".contains(c)
                    })
                    || !valid_domain(domain)
                {
                    return Err("addresses must be complete email addresses");
                }
                Ok(address.to_ascii_lowercase())
            })
            .collect::<Result<HashSet<_>, _>>()?;
        let domains = domains
            .into_iter()
            .map(|domain| {
                if !valid_domain(&domain) {
                    return Err("domains must be exact DNS names (use ASCII or punycode)");
                }
                Ok(domain.to_ascii_lowercase())
            })
            .collect::<Result<HashSet<_>, _>>()?;
        if patterns.iter().any(|pattern| {
            pattern.trim().is_empty()
                || pattern.len() > 256
                || pattern.chars().any(char::is_control)
        }) {
            return Err(
                "each pattern must be 1–256 bytes and contain no control characters".into(),
            );
        }
        let patterns =
            RegexSetBuilder::new(patterns.iter().map(|pattern| format!(r"\A(?:{pattern})\z")))
                .case_insensitive(true)
                .size_limit(512 * 1024)
                .dfa_size_limit(128 * 1024)
                .build()
                .map_err(|error| format!("invalid or too complex sender pattern: {error}"))?;
        Ok(Self(Arc::new(Compiled {
            addresses,
            domains,
            patterns,
        })))
    }

    pub fn is_restricted(&self) -> bool {
        !self.0.addresses.is_empty() || !self.0.domains.is_empty() || !self.0.patterns.is_empty()
    }

    pub fn allows(&self, address: &str) -> bool {
        if !self.is_restricted() {
            return true;
        }
        let address = if address.bytes().any(|byte| byte.is_ascii_uppercase()) {
            Cow::Owned(address.to_ascii_lowercase())
        } else {
            Cow::Borrowed(address)
        };
        self.0.addresses.contains(address.as_ref())
            || address
                .rsplit_once('@')
                .is_some_and(|(_, domain)| self.0.domains.contains(domain))
            || self.0.patterns.is_match(&address)
    }
}

fn valid_domain(domain: &str) -> bool {
    domain.len() <= 253
        && domain.split('.').all(|label| {
            !label.is_empty()
                && label.len() <= 63
                && !label.starts_with('-')
                && !label.ends_with('-')
                && label
                    .bytes()
                    .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
        })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn unrestricted_by_default_and_matches_only_complete_addresses() {
        assert!(
            SenderRestrictions::parse(&json!({}))
                .unwrap()
                .allows("any@some.test")
        );
        let rules = SenderRestrictions::parse(&json!({
            "addresses": ["owner@example.test"],
            "domains": ["team.example.test"],
            "patterns": [r"owner\+[a-z0-9]+@example\.test"]
        }))
        .unwrap();
        for address in [
            "OWNER@EXAMPLE.TEST",
            "a@team.example.test",
            "owner+NEWS@example.test",
        ] {
            assert!(rules.allows(address));
        }
        for address in [
            "notowner+news@example.test",
            "a@team.example.test.evil",
            "owner+news@example.test.evil",
            "other@example.test",
        ] {
            assert!(!rules.allows(address));
        }
    }

    #[test]
    fn rejects_invalid_rules() {
        for value in [
            json!({"patterns":["("]}),
            json!({"unknown":[]}),
            json!({"domains":["*.example.test"]}),
            json!({"addresses":["Name <a@example.test>"]}),
        ] {
            assert!(SenderRestrictions::parse(&value).is_err());
        }
    }
}
