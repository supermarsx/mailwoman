use serde::Deserialize;
use serde_json::Value;
use std::collections::{HashMap, HashSet};

const TOOLS: &[&str] = &[
    "drafts.create",
    "mail.search",
    "mail.read",
    "folders.list",
    "mail.archive",
    "mail.smartArchive",
    "mail.related",
    "mail.move",
    "mail.markRead",
    "mail.delete",
    "mail.unsubscribe",
    "selection.set",
    "selection.all",
    "selection.clear",
    "folders.empty",
    "outbox.list",
    "settings.list",
    "settings.set",
    "index.status",
    "index.rebuild",
    "triggers.list",
    "triggers.run",
    "todo.list",
    "todo.plan",
    "todo.update",
    "goal.status",
];

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Configuration {
    id: String,
    name: String,
    mode: String,
    personality: String,
    instructions: String,
    provider_profile_id: String,
    tools: Vec<String>,
    confirmation: String,
    tool_confirmations: HashMap<String, String>,
}

fn text(value: &str, max: usize) -> bool {
    value.encode_utf16().count() <= max
        && !value.chars().any(
            |c| matches!(c, '\u{0}'..='\u{8}' | '\u{b}'..='\u{c}' | '\u{e}'..='\u{1f}' | '\u{7f}'),
        )
}
fn confirmation(value: &str) -> bool {
    matches!(value, "always" | "policy")
}

/// Configurations request tools and stricter review; they never grant rights or
/// select a provider outside the administrator's assigned profile.
pub(super) fn valid(value: &Value) -> bool {
    let Ok(rows) = serde_json::from_value::<Vec<Configuration>>(value.clone()) else {
        return false;
    };
    if rows.len() > 20 {
        return false;
    }
    let mut ids = HashSet::new();
    rows.iter().all(|row| {
        text(&row.id, 80)
            && row.id.strip_prefix("custom:").is_some_and(|id| {
                !id.is_empty()
                    && id
                        .bytes()
                        .all(|c| c.is_ascii_alphanumeric() || matches!(c, b'_' | b'-'))
            })
            && ids.insert(&row.id)
            && text(&row.name, 80)
            && !row.name.trim().is_empty()
            && matches!(row.mode.as_str(), "chat" | "agent")
            && matches!(
                row.personality.as_str(),
                "balanced" | "concise" | "friendly" | "analytical" | "custom"
            )
            && text(&row.instructions, 8000)
            && text(&row.provider_profile_id, 128)
            && row.tools.len() <= TOOLS.len()
            && row.tools.iter().all(|tool| TOOLS.contains(&tool.as_str()))
            && row.tools.iter().collect::<HashSet<_>>().len() == row.tools.len()
            && confirmation(&row.confirmation)
            && row
                .tool_confirmations
                .iter()
                .all(|(tool, choice)| TOOLS.contains(&tool.as_str()) && confirmation(choice))
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn row() -> Value {
        json!({"id":"custom:work","name":"Work","mode":"agent","personality":"analytical","instructions":"Review evidence.\nExplain uncertainty.","providerProfileId":"","tools":["mail.search","todo.plan"],"confirmation":"policy","toolConfirmations":{"mail.search":"always"}})
    }

    #[test]
    fn configurations_are_bounded_and_cannot_grant_permissions() {
        assert!(valid(&json!([])));
        assert!(valid(&json!([row()])));
        assert!(!valid(&json!([row(), row()])));
        for (key, value) in [
            ("id", json!("preset:triage")),
            ("mode", json!("unrestricted")),
            ("personality", json!("unknown")),
            ("tools", json!(["mail.send"])),
            ("tools", json!(["todo.list", "todo.list"])),
            ("confirmation", json!("never")),
            ("toolConfirmations", json!({"mail.delete":"never"})),
            ("instructions", json!("x".repeat(8001))),
            ("name", json!("\u{0}")),
        ] {
            let mut bad = row();
            bad[key] = value;
            assert!(!valid(&json!([bad])), "accepted invalid {key}");
        }
        let mut bad = row();
        bad["allowBypass"] = json!(true);
        assert!(!valid(&json!([bad])));
        let too_many: Vec<_> = (0..21)
            .map(|id| {
                let mut value = row();
                value["id"] = json!(format!("custom:{id}"));
                value
            })
            .collect();
        assert!(!valid(&json!(too_many)));
    }

    #[test]
    fn agent_defaults_and_limits_are_user_and_admin_configurable() {
        use crate::settings_registry::{GDU, lookup, validate};
        for key in [
            "agentMode",
            "agentGoals",
            "agentPersistence",
            "activitySummaries",
            "allowTaskTools",
        ] {
            let setting = lookup(&format!("assistant.{key}")).unwrap();
            assert_eq!(setting.scopes, GDU);
            assert_eq!(setting.default_value(), json!(true));
        }
        for (key, min, max) in [
            ("agentGoalMaxTurns", 1, 100),
            ("agentGoalMaxRetries", 0, 3),
            ("agentGoalRetentionDays", 1, 3650),
        ] {
            let setting = lookup(&format!("assistant.{key}")).unwrap();
            assert_eq!(setting.scopes, GDU);
            for value in [min, max] {
                assert!(validate(setting, &json!(value), "value").is_ok());
            }
            for value in [min - 1, max + 1] {
                assert!(validate(setting, &json!(value), "value").is_err());
            }
        }
        assert_eq!(
            lookup("assistant.allowBypass").unwrap().default_value(),
            json!(false)
        );
        assert_eq!(
            lookup("assistant.activeConfiguration")
                .unwrap()
                .default_value(),
            json!("preset:triage")
        );
        let setting = lookup("assistant.configurations").unwrap();
        assert_eq!(setting.scopes, GDU);
        assert!(validate(setting, &json!([row()]), "value").is_ok());
        assert!(validate(setting, &json!([{"allowBypass":true}]), "value").is_err());
    }
}
