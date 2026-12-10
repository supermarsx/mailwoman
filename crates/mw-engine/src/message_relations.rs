use serde_json::{Value, json};

use crate::engine::Engine;

const MAX_SOURCES: usize = 100;
const MAX_RESULTS: usize = 100;
const MAX_ID_BYTES: usize = 255;

fn valid_email_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= MAX_ID_BYTES && !id.chars().any(char::is_control)
}

pub(super) fn submission_sources(value: Option<&Value>) -> Result<Option<Value>, Value> {
    let Some(value) = value else { return Ok(None) };
    let invalid = || json!({"type": "invalidProperties", "properties": ["mailwomanSource"]});
    let sources = value
        .as_array()
        .filter(|list| list.len() <= MAX_SOURCES)
        .ok_or_else(invalid)?;
    let mut links = std::collections::BTreeSet::new();
    for source in sources {
        let id = source["emailId"]
            .as_str()
            .filter(|id| valid_email_id(id))
            .ok_or_else(invalid)?;
        let kind = match source["keyword"].as_str() {
            Some("$answered") => "answered",
            Some("$forwarded") => "forwarded",
            _ => return Err(invalid()),
        };
        links.insert((id, kind));
    }
    Ok((!links.is_empty()).then(|| json!(links)))
}

impl Engine {
    pub(super) async fn message_relation_get(&self, account_id: &str, args: &Value) -> Value {
        let (Some(source), Some(kind @ ("answered" | "forwarded"))) = (
            args["emailId"].as_str().filter(|id| valid_email_id(id)),
            args["kind"].as_str(),
        ) else {
            return json!({"type": "invalidArguments"});
        };
        let mut ids = match self
            .store()
            .related_sent_ids(account_id, source, kind, (MAX_RESULTS + 1) as i64)
            .await
        {
            Ok(ids) => ids,
            Err(error) => {
                tracing::warn!(%error, "could not load related sent messages");
                return json!({"type": "serverFail"});
            }
        };
        let has_more = ids.len() > MAX_RESULTS;
        ids.truncate(MAX_RESULTS);
        json!({"accountId": account_id, "emailIds": ids, "hasMore": has_more})
    }
}
