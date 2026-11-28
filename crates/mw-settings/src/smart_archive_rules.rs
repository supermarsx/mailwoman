use serde_json::Value;
use std::collections::HashSet;
fn text(value: Option<&Value>, max: usize) -> Option<&str> {
    value.and_then(Value::as_str).filter(|s| {
        !s.trim().is_empty()
            && s.encode_utf16().count() <= max
            && !s.chars().any(|c| c <= '\u{1f}' || c == '\u{7f}')
    })
}
pub(super) fn valid(value: &Value) -> bool {
    let Some(rows) = value.as_array() else {
        return false;
    };
    if rows.len() > 100 {
        return false;
    }
    let mut ids = HashSet::new();
    for value in rows {
        let Some(row) = value.as_object() else {
            return false;
        };
        if row.keys().any(|k| {
            !matches!(
                k.as_str(),
                "id" | "enabled"
                    | "accountId"
                    | "storageAuthority"
                    | "sender"
                    | "senderDomain"
                    | "subjectContains"
                    | "bodyContains"
                    | "action"
                    | "folderId"
            )
        }) {
            return false;
        }
        let Some(id) = text(row.get("id"), 64) else {
            return false;
        };
        if !ids.insert(id)
            || row.get("enabled").and_then(Value::as_bool).is_none()
            || text(row.get("accountId"), 512).is_none()
            || text(row.get("storageAuthority"), 512).is_none()
        {
            return false;
        }
        let action = row.get("action").and_then(Value::as_str);
        if !matches!(action, Some("archive" | "skip")) {
            return false;
        }
        if row.contains_key("sender")
            && !text(row.get("sender"), 320)
                .is_some_and(|s| s.contains('@') && !s.trim().starts_with('@'))
        {
            return false;
        }
        if row.contains_key("senderDomain")
            && !text(row.get("senderDomain"), 253).is_some_and(|s| {
                !s.chars()
                    .any(|c| c.is_whitespace() || matches!(c, '@' | '/' | '\\' | ':'))
            })
        {
            return false;
        }
        if ["subjectContains", "bodyContains"]
            .iter()
            .any(|k| row.contains_key(*k) && text(row.get(*k), 512).is_none())
        {
            return false;
        }
        if row.contains_key("folderId")
            && (action != Some("archive") || text(row.get("folderId"), 512).is_none())
        {
            return false;
        }
        if !["sender", "senderDomain", "subjectContains", "bodyContains"]
            .iter()
            .any(|k| row.contains_key(*k))
        {
            return false;
        }
    }
    true
}
#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test]
    fn smart_archive_rules_scope_criteria_and_bounds() {
        let rule = json!({"id":"r","enabled":true,"accountId":"a","storageAuthority":"owner:a","sender":"a@example.test","action":"archive","folderId":"projects"});
        assert!(valid(&json!([rule.clone()])));
        for field in ["accountId", "storageAuthority", "sender"] {
            let mut bad = rule.clone();
            bad.as_object_mut().unwrap().remove(field);
            assert!(!valid(&json!([bad])), "{field}");
        }
        for (key, value) in [
            ("unknown", json!(1)),
            ("senderDomain", json!("https://example.test")),
            ("enabled", json!(1)),
            ("action", json!("skip")),
            ("bodyContains", json!("a\nb")),
        ] {
            let mut bad = rule.clone();
            bad[key] = value;
            assert!(!valid(&json!([bad])), "{key}");
        }
        assert!(!valid(&json!([rule.clone(), rule.clone()])));
        assert!(!valid(&Value::Array(vec![rule; 101])));
        assert!(valid(&json!([])));
        assert!(valid(
            &json!([{"id":"s","enabled":false,"accountId":"a","storageAuthority":"link:x","senderDomain":"example.test","subjectContains":"Invoice","bodyContains":"Receipt","action":"skip"}])
        ));
    }
}
