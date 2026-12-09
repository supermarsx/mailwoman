use super::*;
use mw_sieve::grammar::{Argument, ArgumentKind, Command, Script, Test};

/// Ignore trivia when comparing the executable content of a redirecting script.
fn forwarding_source(source: &str) -> Option<Result<Script, String>> {
    let Ok((mut script, analysis)) = mw_sieve::extensions::check(source) else {
        // An imported provider script can use extensions we cannot analyze.
        return Some(Err(source.to_owned()));
    };
    if analysis.redirects.is_empty() && analysis.includes.is_empty() {
        return None;
    }
    for command in &mut script.commands {
        normalize_command(command);
    }
    Some(Ok(script))
}

fn normalize_command(command: &mut Command) {
    command.span = Default::default();
    command.name.make_ascii_lowercase();
    normalize_arguments(&mut command.arguments);
    normalize_tests(&mut command.tests);
    if let Some(block) = &mut command.block {
        block.span = Default::default();
        for command in &mut block.commands {
            normalize_command(command);
        }
    }
}

fn normalize_tests(tests: &mut [Test]) {
    for test in tests {
        test.span = Default::default();
        test.name.make_ascii_lowercase();
        normalize_arguments(&mut test.arguments);
        normalize_tests(&mut test.tests);
    }
}

fn normalize_arguments(arguments: &mut [Argument]) {
    for argument in arguments {
        argument.span = Default::default();
        match &mut argument.kind {
            ArgumentKind::Tag(tag) => tag.make_ascii_lowercase(),
            ArgumentKind::Strings { values, .. } => {
                for value in values {
                    value.span = Default::default();
                    value.multiline = false;
                }
            }
            ArgumentKind::Number(_) => {}
        }
    }
}

fn source_changed(old: &str, new: &str) -> bool {
    old != new && forwarding_source(old) != forwarding_source(new)
}

pub(super) fn forwarding_rows_changed(old: &[SieveScriptRow], rows: &[SieveScriptRow]) -> bool {
    rows.iter().any(
        |row| match old.iter().find(|prior| prior.id() == row.id()) {
            Some(prior) => {
                source_changed(&prior.content, &row.content)
                    || (prior.active != row.active && forwarding_source(&row.content).is_some())
            }
            None => forwarding_source(&row.content).is_some(),
        },
    ) || old.iter().any(|prior| {
        !rows.iter().any(|row| row.id() == prior.id())
            && forwarding_source(&prior.content).is_some()
    })
}

impl Engine {
    /// Classify the batch before dispatch so a refused write can be retried
    /// without replaying any earlier method in that batch.
    pub async fn requests_forwarding_change(
        &self,
        account: &str,
        request: &Value,
        ctx: &mut SieveContext,
    ) -> Result<bool, Value> {
        let Some(calls) = request["methodCalls"].as_array() else {
            return Ok(false);
        };
        let mut scripts = None;
        for call in calls {
            match call[0].as_str() {
                Some("MailRule/set") => {
                    if set_has_reference(&call[1], &["#create", "#update", "#destroy"])
                        || self
                            .mail_rule_requests_forwarding(account, &call[1])
                            .await?
                    {
                        return Ok(true);
                    }
                }
                Some("SieveScript/set") if script_set_has_mutation(&call[1]) => {
                    if set_has_reference(&call[1], SCRIPT_SET_REFERENCES) {
                        return Ok(true);
                    }
                    if scripts.is_none() {
                        let lock = account_lock(account);
                        let _guard = lock.lock().await;
                        scripts = Some(self.sieve_snapshot(account, ctx).await?);
                    }
                    if self
                        .script_requests_forwarding(
                            account,
                            &call[1],
                            scripts.as_deref().unwrap_or_default(),
                            &HashMap::new(),
                        )
                        .await
                    {
                        return Ok(true);
                    }
                }
                _ => {}
            }
        }
        Ok(false)
    }

    pub(super) async fn script_requests_forwarding(
        &self,
        account: &str,
        args: &Value,
        rows: &[SieveScriptRow],
        created_ids: &HashMap<String, String>,
    ) -> bool {
        for (create, field) in [(true, "create"), (false, "update")] {
            if let Some(items) = args[field].as_object() {
                for (id, patch) in items {
                    let prior = rows.iter().find(|row| row.id() == *id);
                    if let Some(blob) = patch.get("blobId") {
                        if blob.as_str().is_some_and(|id| id.starts_with('#')) {
                            return true;
                        }
                        if let Ok(source) = self.sieve_source(account, blob).await {
                            let changes = if create {
                                forwarding_source(&source).is_some()
                            } else {
                                prior.is_some_and(|prior| source_changed(&prior.content, &source))
                            };
                            if changes {
                                return true;
                            }
                        }
                    }
                }
            }
        }
        if args["destroy"].as_array().is_some_and(|ids| {
            ids.iter().any(|id| {
                rows.iter().any(|row| {
                    id.as_str() == Some(row.id().as_str())
                        && forwarding_source(&row.content).is_some()
                })
            })
        }) {
            return true;
        }
        let active = rows.iter().find(|row| row.active);
        let active_forwards = active.is_some_and(|row| forwarding_source(&row.content).is_some());
        let Some(target) = args["onSuccessActivateScript"].as_str() else {
            return args["onSuccessDeactivateScript"] == true && active_forwards;
        };
        if let Some(reference) = target.strip_prefix('#') {
            if let Some(create) = args["create"].get(reference) {
                // Creation above already checked the target's content.
                return active_forwards && create.is_object();
            }
            if !created_ids.contains_key(reference) {
                // It can be an activation of a script created by an earlier call.
                return true;
            }
        }
        let target = target
            .strip_prefix('#')
            .and_then(|id| created_ids.get(id))
            .map(String::as_str)
            .unwrap_or(target);
        let Some(chosen) = rows.iter().find(|row| row.id() == target) else {
            return args["onSuccessDeactivateScript"] == true && active_forwards;
        };
        !chosen.active && (active_forwards || forwarding_source(&chosen.content).is_some())
    }
}

pub fn script_set_has_mutation(args: &Value) -> bool {
    ["create", "update"].into_iter().any(|field| {
        args[field]
            .as_object()
            .is_some_and(|items| !items.is_empty())
    }) || args["destroy"]
        .as_array()
        .is_some_and(|items| !items.is_empty())
        || args["onSuccessActivateScript"].is_string()
        || args["onSuccessDeactivateScript"] == true
        || set_has_reference(args, SCRIPT_SET_REFERENCES)
}

const SCRIPT_SET_REFERENCES: &[&str] = &[
    "#create",
    "#update",
    "#destroy",
    "#onSuccessActivateScript",
    "#onSuccessDeactivateScript",
];

fn set_has_reference(args: &Value, fields: &[&str]) -> bool {
    fields.iter().any(|field| args.get(*field).is_some())
}

#[cfg(test)]
mod tests {
    use super::source_changed;

    #[test]
    fn a_changed_redirect_condition_counts_even_when_the_destination_matches() {
        let targeted = r#"if header :is "subject" "invoice" { redirect "next@example.test"; }"#;
        let wider = r#"if header :contains "subject" "invoice" { redirect "next@example.test"; }"#;
        let formatted = format!("# formatting only\n    {targeted}\n");
        assert!(source_changed(targeted, wider));
        assert!(source_changed(targeted, "keep;"));
        assert!(!source_changed(targeted, &formatted));
    }
}
