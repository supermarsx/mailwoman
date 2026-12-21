//! Personal-data breach register: incidents, their trail and the delivery log of
//! data-subject notices.
//!
//! An incident row keeps the filterable columns and the clock; everything else
//! is in `body_json` and is changed with a compare-and-set on `rev`.
use crate::{Store, StoreError, q};
use serde::Serialize;
use serde_json::Value;

/// Internal trace input. Never serialize the raw alert detail or address.
pub struct OperationalAuditEvent {
    pub id: String,
    pub ts: String,
    pub actor: String,
    pub actor_kind: String,
    pub action: String,
    pub request_id: Option<String>,
    pub ip: Option<String>,
    pub alert_json: Option<String>,
}

#[derive(Clone, Copy)]
pub enum TraceCursor<'a> {
    Earlier(&'a str),
    Later(&'a str),
}

#[derive(Default)]
pub struct TracePage {
    pub events: Vec<OperationalAuditEvent>,
    pub earlier: Option<String>,
    pub later: Option<String>,
}

fn audit_event(row: &crate::backend::Row) -> OperationalAuditEvent {
    OperationalAuditEvent {
        id: row.get_string("id"),
        ts: row.get_string("ts"),
        actor: row.get_string("actor"),
        actor_kind: row.get_string("actor_kind"),
        action: row.get_string("action"),
        request_id: row.get_opt_string("request_id"),
        ip: row.get_opt_string("ip"),
        alert_json: row.get_opt_string("alert_json"),
    }
}

/// One incident as stored.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BreachRow {
    pub id: String,
    pub title: String,
    /// Empty for an incident that is not tied to one domain.
    pub domain: String,
    pub status: String,
    pub severity: String,
    pub source: String,
    pub detected_at: i64,
    pub aware_at: Option<i64>,
    pub deadline_at: Option<i64>,
    pub assignee: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
    pub rev: i64,
    pub body_json: String,
}

/// One entry of an incident's trail.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BreachEvent {
    pub id: String,
    pub incident_id: String,
    pub ts: i64,
    pub actor: String,
    pub kind: String,
    pub detail: Value,
}

/// One delivery of a notice to one recipient on one channel.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BreachDelivery {
    pub id: String,
    pub incident_id: String,
    pub notice_id: String,
    pub recipient: String,
    pub channel: String,
    pub status: String,
    pub detail: String,
    pub ts: i64,
}

fn row_of(r: &crate::backend::Row) -> BreachRow {
    BreachRow {
        id: r.get_string("id"),
        title: r.get_string("title"),
        domain: r.get_string("domain"),
        status: r.get_string("status"),
        severity: r.get_string("severity"),
        source: r.get_string("source"),
        detected_at: r.get_i64("detected_at"),
        aware_at: r.get_opt_i64("aware_at"),
        deadline_at: r.get_opt_i64("deadline_at"),
        assignee: r.get_opt_string("assignee"),
        created_at: r.get_i64("created_at"),
        updated_at: r.get_i64("updated_at"),
        rev: r.get_i64("rev"),
        body_json: r.get_string("body_json"),
    }
}

impl Store {
    /// Resolve a retained alert by its primary key, independent of the scan cursor.
    pub async fn operational_alert(
        &self,
        id: &str,
    ) -> Result<Option<OperationalAuditEvent>, StoreError> {
        Ok(q(
            "SELECT id,ts,actor,actor_kind,action,request_id,ip,detail_json AS alert_json
              FROM audit_log WHERE id=?1 AND action='session-security-alert'
              AND actor_kind IN ('user','admin') AND actor<>''",
        )
        .bind(id)
        .fetch_optional(&self.backend)
        .await?
        .as_ref()
        .map(audit_event))
    }

    /// Each half uses an exclusive (timestamp, id) boundary. A cursor must
    /// belong to this principal, this time window and the requested half.
    pub async fn operational_audit_neighbors(
        &self,
        source: &OperationalAuditEvent,
        window_seconds: i64,
        cursor: Option<TraceCursor<'_>>,
        per_side: usize,
    ) -> Result<Option<TracePage>, StoreError> {
        let limit = per_side.clamp(1, 50);
        let at = chrono::DateTime::parse_from_rfc3339(&source.ts)
            .map_err(|_| StoreError::Invalid("invalid trace source timestamp"))?;
        let width = chrono::Duration::seconds(window_seconds.clamp(1, 86400));
        let stamp = |t: chrono::DateTime<chrono::FixedOffset>| {
            t.to_utc()
                .to_rfc3339_opts(chrono::SecondsFormat::Nanos, true)
        };
        let start = stamp(at - width);
        let end = stamp(at + width);
        let next_second = (at.to_utc() + width + chrono::Duration::seconds(1))
            .format("%Y-%m-%dT%H:%M:%S")
            .to_string();
        let source_key = stamp(at);
        // Keep the indexable UTC second range. Normalize both +00:00 and Z
        // and right-pad variable fractions to compare instants exactly, even
        // on SQLite where the date functions would round to milliseconds.
        static SQL: std::sync::OnceLock<[(String, String); 2]> = std::sync::OnceLock::new();
        let queries = SQL.get_or_init(|| {
            let candidates = "WITH candidates AS (
                SELECT id,ts,actor,actor_kind,action,request_id,ip,
                    CASE WHEN action='session-security-alert' THEN detail_json END AS alert_json,
                    substr(ts,1,19)||'.'||substr(substr(replace(replace(ts,'+00:00',''),'Z',''),21)||'000000000',1,9)||'Z' AS stamp
                FROM audit_log WHERE actor=?1 AND actor_kind=?2
                  AND ts>=substr(?3,1,19) AND ts<?8
            )";
            [("<", "DESC"), (">", "ASC")].map(|(cmp, order)| {
                let range = format!("FROM candidates WHERE stamp BETWEEN ?3 AND ?4 AND (stamp,id) {cmp} (?5,?6)");
                (
                    format!("{candidates} SELECT stamp {range} AND id=?7"),
                    format!("{candidates} SELECT * {range} ORDER BY stamp {order},id {order} LIMIT ?7"),
                )
            })
        });
        let mut page = TracePage::default();
        for (index, (check, list)) in queries.iter().enumerate() {
            let earlier = index == 0;
            let (boundary, id) = match cursor {
                None => (source_key.clone(), source.id.as_str()),
                Some(TraceCursor::Earlier(_)) if !earlier => continue,
                Some(TraceCursor::Later(_)) if earlier => continue,
                Some(TraceCursor::Earlier(id) | TraceCursor::Later(id)) => {
                    let Some(stamp) = q(check)
                        .bind(&source.actor)
                        .bind(&source.actor_kind)
                        .bind(&start)
                        .bind(&end)
                        .bind(&source_key)
                        .bind(&source.id)
                        .bind(id)
                        .bind(&next_second)
                        .fetch_opt_scalar_string(&self.backend)
                        .await?
                    else {
                        return Ok(None);
                    };
                    (stamp, id)
                }
            };
            let rows = q(list)
                .bind(&source.actor)
                .bind(&source.actor_kind)
                .bind(&start)
                .bind(&end)
                .bind(boundary)
                .bind(id)
                .bind((limit + 1) as i64)
                .bind(&next_second)
                .fetch_all(&self.backend)
                .await?;
            if rows.len() > limit {
                let next = Some(rows[limit - 1].get_string("id"));
                if earlier {
                    page.earlier = next;
                } else {
                    page.later = next;
                }
            }
            page.events.extend(rows.iter().take(limit).map(audit_event));
            if earlier {
                page.events.reverse();
            }
        }
        Ok(Some(page))
    }

    pub async fn breach_insert(&self, row: &BreachRow) -> Result<(), StoreError> {
        q("INSERT INTO breach_incident(id,title,domain,status,severity,source,detected_at,aware_at,deadline_at,assignee,created_at,updated_at,rev,body_json) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)")
            .bind(&row.id).bind(&row.title).bind(&row.domain).bind(&row.status)
            .bind(&row.severity).bind(&row.source).bind(row.detected_at)
            .bind(row.aware_at).bind(row.deadline_at).bind(row.assignee.clone())
            .bind(row.created_at).bind(row.updated_at).bind(row.rev).bind(&row.body_json)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    pub async fn breach_get(&self, id: &str) -> Result<Option<BreachRow>, StoreError> {
        Ok(q("SELECT id,title,domain,status,severity,source,detected_at,aware_at,deadline_at,assignee,created_at,updated_at,rev,body_json FROM breach_incident WHERE id=?1")
            .bind(id)
            .fetch_optional(&self.backend)
            .await?
            .as_ref()
            .map(row_of))
    }

    /// Write `row` when the stored `rev` is still `row.rev`; the stored rev
    /// becomes `row.rev + 1`. `false` when another writer got there first.
    pub async fn breach_update(&self, row: &BreachRow, now: i64) -> Result<bool, StoreError> {
        let n = q("UPDATE breach_incident SET title=?3,domain=?4,status=?5,severity=?6,source=?7,detected_at=?8,aware_at=?9,deadline_at=?10,assignee=?11,updated_at=?12,rev=?2+1,body_json=?13 WHERE id=?1 AND rev=?2")
            .bind(&row.id).bind(row.rev).bind(&row.title).bind(&row.domain)
            .bind(&row.status).bind(&row.severity).bind(&row.source).bind(row.detected_at)
            .bind(row.aware_at).bind(row.deadline_at).bind(row.assignee.clone())
            .bind(now).bind(&row.body_json)
            .execute(&self.backend)
            .await?;
        Ok(n == 1)
    }

    /// Newest detection first, at most 5000.
    pub async fn breach_list(&self) -> Result<Vec<BreachRow>, StoreError> {
        Ok(q("SELECT id,title,domain,status,severity,source,detected_at,aware_at,deadline_at,assignee,created_at,updated_at,rev,body_json FROM breach_incident ORDER BY detected_at DESC,id LIMIT 5000")
            .fetch_all(&self.backend)
            .await?
            .iter()
            .map(row_of)
            .collect())
    }

    pub async fn breach_event_add(
        &self,
        incident_id: &str,
        actor: &str,
        kind: &str,
        detail: &Value,
        now: i64,
    ) -> Result<(), StoreError> {
        q("INSERT INTO breach_event(id,incident_id,ts,actor,kind,detail_json) VALUES(?1,?2,?3,?4,?5,?6)")
            .bind(uuid::Uuid::new_v4().to_string())
            .bind(incident_id)
            .bind(now)
            .bind(actor)
            .bind(kind)
            .bind(detail.to_string())
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    pub async fn breach_events(&self, incident_id: &str) -> Result<Vec<BreachEvent>, StoreError> {
        Ok(q("SELECT id,incident_id,ts,actor,kind,detail_json FROM breach_event WHERE incident_id=?1 ORDER BY ts,id LIMIT 5000")
            .bind(incident_id)
            .fetch_all(&self.backend)
            .await?
            .iter()
            .map(|r| BreachEvent {
                id: r.get_string("id"),
                incident_id: r.get_string("incident_id"),
                ts: r.get_i64("ts"),
                actor: r.get_string("actor"),
                kind: r.get_string("kind"),
                detail: serde_json::from_str(&r.get_string("detail_json")).unwrap_or(Value::Null),
            })
            .collect())
    }

    pub async fn breach_delivery_add(&self, d: &BreachDelivery) -> Result<(), StoreError> {
        q("INSERT INTO breach_delivery(id,incident_id,notice_id,recipient,channel,status,detail,ts) VALUES(?1,?2,?3,?4,?5,?6,?7,?8)")
            .bind(&d.id).bind(&d.incident_id).bind(&d.notice_id).bind(&d.recipient)
            .bind(&d.channel).bind(&d.status).bind(&d.detail).bind(d.ts)
            .execute(&self.backend)
            .await?;
        Ok(())
    }

    pub async fn breach_deliveries(
        &self,
        incident_id: &str,
    ) -> Result<Vec<BreachDelivery>, StoreError> {
        Ok(q("SELECT id,incident_id,notice_id,recipient,channel,status,detail,ts FROM breach_delivery WHERE incident_id=?1 ORDER BY ts,id LIMIT 20000")
            .bind(incident_id)
            .fetch_all(&self.backend)
            .await?
            .iter()
            .map(|r| BreachDelivery {
                id: r.get_string("id"),
                incident_id: r.get_string("incident_id"),
                notice_id: r.get_string("notice_id"),
                recipient: r.get_string("recipient"),
                channel: r.get_string("channel"),
                status: r.get_string("status"),
                detail: r.get_string("detail"),
                ts: r.get_i64("ts"),
            })
            .collect())
    }

    /// Delete closed incidents last changed before `before`, with their trail and
    /// delivery log. Open incidents are never removed. Returns the incidents removed.
    pub async fn breach_purge_closed_before(&self, before: i64) -> Result<u64, StoreError> {
        let ids: Vec<String> = q("SELECT id FROM breach_incident WHERE status IN ('closed','not-notifiable') AND updated_at<?1")
            .bind(before)
            .fetch_all(&self.backend)
            .await?
            .iter()
            .map(|r| r.get_string("id"))
            .collect();
        for id in &ids {
            q("DELETE FROM breach_delivery WHERE incident_id=?1")
                .bind(id.as_str())
                .execute(&self.backend)
                .await?;
            q("DELETE FROM breach_event WHERE incident_id=?1")
                .bind(id.as_str())
                .execute(&self.backend)
                .await?;
            q("DELETE FROM breach_incident WHERE id=?1")
                .bind(id.as_str())
                .execute(&self.backend)
                .await?;
        }
        Ok(ids.len() as u64)
    }

    /// Composite cursor avoids losing security signals with equal timestamps.
    pub async fn operational_audit_after(
        &self,
        after: &str,
        id: &str,
        limit: i64,
    ) -> Result<Vec<crate::AuditRow>, StoreError> {
        Ok(q("SELECT id,ts,actor,actor_kind,action,target,detail_json,ip FROM audit_log WHERE ts>?1 OR (ts=?1 AND id>?2) ORDER BY ts,id LIMIT ?3").bind(after).bind(id).bind(limit.clamp(1,1000)).fetch_all(&self.backend).await?.iter().map(|r|crate::AuditRow{id:r.get_string("id"),ts:r.get_string("ts"),actor:r.get_string("actor"),actor_kind:r.get_string("actor_kind"),action:r.get_string("action"),target:r.get_opt_string("target"),detail_json:r.get_string("detail_json"),ip:r.get_opt_string("ip")}).collect())
    }

    /// Audit rows newer than `after` (RFC 3339, exclusive), oldest first, for the
    /// breach automation's cursor.
    pub async fn breach_audit_after(
        &self,
        after: &str,
        limit: i64,
    ) -> Result<Vec<crate::AuditRow>, StoreError> {
        Ok(q("SELECT id, ts, actor, actor_kind, action, target, detail_json, ip FROM audit_log WHERE ts>?1 ORDER BY ts,id LIMIT ?2")
            .bind(after)
            .bind(limit.clamp(1, 2000))
            .fetch_all(&self.backend)
            .await?
            .iter()
            .map(|r| crate::AuditRow {
                id: r.get_string("id"),
                ts: r.get_string("ts"),
                actor: r.get_string("actor"),
                actor_kind: r.get_string("actor_kind"),
                action: r.get_string("action"),
                target: r.get_opt_string("target"),
                detail_json: r.get_string("detail_json"),
                ip: r.get_opt_string("ip"),
            })
            .collect())
    }
}
