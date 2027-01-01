//! `AddressBook/*`, `ContactCard/*`, `ContactGroup/*` (frozen §2.2): CardDAV /
//! vCard-backed contacts. `vcard_raw` is the round-trip source of truth (plan
//! risk #13); the projection is `mw_ics::parse_vcard`. Properties the projection
//! has no field for travel with the stored card under [`VCARD_EXTRA`] and are
//! written back on every save; that key never leaves the engine and is never
//! taken from a client. Includes merge-duplicates
//! (fold into a kept card, or the original new-card form — either way the
//! sources are tombstoned, reversibly), vCard/CSV import/export, and the
//! Compose recipient `autocomplete`.

use mw_store::{AddressBookRow, ContactGroupRow, ContactRow};
use serde_json::{Value, json};

use crate::account::AccountRuntime;
use crate::backend::{EngineError, Result};
use crate::change::{ChangeOp, ChangeType};
use crate::engine::Engine;

use super::events::resource_href;
use super::{
    SetOutcome, gen_id, gen_token, get_response, query_response, server_fail, set_error, wanted_ids,
};

/// The projection key under which `mw_ics::parse_vcard` returns, and
/// `mw_ics::emit_vcard` writes back, the content lines of vCard properties that
/// have no field (`PHOTO`, `CATEGORIES`, `X-…`). The name is fixed by
/// `mw-ics/src/vcard.rs` (`EXTRA`).
const VCARD_EXTRA: &str = "vcardExtra";

impl Engine {
    async fn owned_address_book(
        &self,
        account_id: &str,
        id: &str,
    ) -> Result<Option<AddressBookRow>> {
        Ok(self
            .store()
            .get_address_book(id)
            .await?
            .filter(|row| row.account_id == account_id))
    }

    async fn owned_contact(&self, account_id: &str, id: &str) -> Result<Option<ContactRow>> {
        let Some(row) = self.store().get_contact(id).await? else {
            return Ok(None);
        };
        Ok(self
            .owned_address_book(account_id, &row.address_book_id)
            .await?
            .map(|_| row))
    }

    async fn owned_contact_group(
        &self,
        account_id: &str,
        id: &str,
    ) -> Result<Option<ContactGroupRow>> {
        let Some(row) = self.store().get_contact_group(id).await? else {
            return Ok(None);
        };
        Ok(self
            .owned_address_book(account_id, &row.address_book_id)
            .await?
            .map(|_| row))
    }

    async fn validate_group_members(&self, account_id: &str, spec: &Value) -> Result<()> {
        if let Some(value) = spec.get("memberIds") {
            let members = value
                .as_array()
                .ok_or_else(|| EngineError::Protocol("memberIds must be an array".into()))?;
            for member in members {
                let id = member.as_str().ok_or_else(|| {
                    EngineError::Protocol("memberIds must contain contact IDs".into())
                })?;
                if self.owned_contact(account_id, id).await?.is_none() {
                    return Err(EngineError::Protocol("unknown contact member".into()));
                }
            }
        }
        Ok(())
    }

    // ── AddressBook/{get,set} ────────────────────────────────────────────────

    pub(crate) async fn address_book_get(&self, account_id: &str, args: &Value) -> Value {
        if let Err(e) = self.ensure_default_address_book(account_id).await {
            return server_fail(e);
        }
        let state = self
            .pim_type_state(account_id, ChangeType::AddressBook)
            .await
            .unwrap_or_default();
        let rows = match self.store().list_address_books(account_id).await {
            Ok(v) => v,
            Err(e) => return server_fail(e),
        };
        let wanted = wanted_ids(args);
        let mut list = Vec::new();
        let mut found = Vec::new();
        for row in &rows {
            if let Some(ids) = &wanted
                && !ids.contains(&row.id)
            {
                continue;
            }
            found.push(row.id.clone());
            list.push(address_book_to_json(row));
        }
        let not_found = match &wanted {
            Some(ids) => ids
                .iter()
                .filter(|id| !found.contains(id))
                .map(|id| json!(id))
                .collect(),
            None => Vec::new(),
        };
        get_response(account_id, &state, list, not_found)
    }

    pub(crate) async fn address_book_set(&self, account_id: &str, args: &Value) -> Value {
        let old_state = self
            .pim_type_state(account_id, ChangeType::AddressBook)
            .await
            .unwrap_or_default();
        let mut out = SetOutcome::default();

        if let Some(creates) = args.get("create").and_then(Value::as_object) {
            for (cid, spec) in creates {
                let id = gen_id("ab");
                let row = AddressBookRow {
                    id: id.clone(),
                    account_id: account_id.to_string(),
                    name: spec
                        .get("name")
                        .and_then(Value::as_str)
                        .unwrap_or("Contacts")
                        .to_string(),
                    is_default: spec
                        .get("isDefault")
                        .and_then(Value::as_bool)
                        .unwrap_or(false),
                    carddav_url: spec
                        .get("carddavUrl")
                        .and_then(Value::as_str)
                        .map(String::from),
                    sync_token: spec
                        .get("syncToken")
                        .and_then(Value::as_str)
                        .map(String::from),
                    ctag: None,
                };
                match self.store().upsert_address_book(&row).await {
                    Ok(()) => {
                        let _ = self
                            .record_pim_change(
                                account_id,
                                ChangeType::AddressBook,
                                &id,
                                ChangeOp::Created,
                            )
                            .await;
                        out.created.insert(cid.clone(), json!({ "id": id }));
                    }
                    Err(e) => {
                        out.not_created
                            .insert(cid.clone(), set_error("serverFail", e));
                    }
                }
            }
        }
        if let Some(updates) = args.get("update").and_then(Value::as_object) {
            for (id, patch) in updates {
                match self.address_book_update(account_id, id, patch).await {
                    Ok(()) => {
                        out.updated.insert(id.clone(), Value::Null);
                    }
                    Err(e) => {
                        out.not_updated
                            .insert(id.clone(), set_error("serverFail", e));
                    }
                }
            }
        }
        if let Some(destroys) = args.get("destroy").and_then(Value::as_array) {
            for id in destroys.iter().filter_map(Value::as_str) {
                if !matches!(self.owned_address_book(account_id, id).await, Ok(Some(_))) {
                    out.not_destroyed.insert(
                        id.to_string(),
                        set_error("notFound", "unknown address book"),
                    );
                    continue;
                }
                match self.store().delete_address_book(id).await {
                    Ok(()) => {
                        let _ = self
                            .record_pim_change(
                                account_id,
                                ChangeType::AddressBook,
                                id,
                                ChangeOp::Destroyed,
                            )
                            .await;
                        out.destroyed.push(json!(id));
                    }
                    Err(e) => {
                        out.not_destroyed
                            .insert(id.to_string(), set_error("serverFail", e));
                    }
                }
            }
        }

        let new_state = self
            .pim_type_state(account_id, ChangeType::AddressBook)
            .await
            .unwrap_or_default();
        self.broadcast_state(account_id).await;
        out.into_response(account_id, &old_state, &new_state)
    }

    async fn address_book_update(&self, account_id: &str, id: &str, patch: &Value) -> Result<()> {
        let mut row = self
            .owned_address_book(account_id, id)
            .await?
            .ok_or_else(|| EngineError::Protocol(format!("unknown address book {id}")))?;
        if let Some(v) = patch.get("name").and_then(Value::as_str) {
            row.name = v.to_string();
        }
        if let Some(v) = patch.get("isDefault").and_then(Value::as_bool) {
            row.is_default = v;
        }
        if let Some(v) = patch.get("carddavUrl") {
            row.carddav_url = v.as_str().map(String::from);
        }
        self.store().upsert_address_book(&row).await?;
        self.record_pim_change(account_id, ChangeType::AddressBook, id, ChangeOp::Updated)
            .await?;
        Ok(())
    }

    // ── ContactCard/{get,set,query,queryChanges} ─────────────────────────────

    pub(crate) async fn contact_get(&self, account_id: &str, args: &Value) -> Value {
        let state = self
            .pim_type_state(account_id, ChangeType::ContactCard)
            .await
            .unwrap_or_default();
        let ids = match wanted_ids(args) {
            Some(ids) => ids,
            None => match self.all_contact_ids(account_id).await {
                Ok(v) => v,
                Err(e) => return server_fail(e),
            },
        };
        let mut list = Vec::new();
        let mut not_found = Vec::new();
        for id in &ids {
            match self.owned_contact(account_id, id).await {
                Ok(Some(row)) => list.push(contact_card_json(&row)),
                Ok(None) => not_found.push(json!(id)),
                Err(e) => return server_fail(e),
            }
        }
        get_response(account_id, &state, list, not_found)
    }

    pub(crate) async fn contact_set(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        args: &Value,
    ) -> Value {
        let old_state = self
            .pim_type_state(account_id, ChangeType::ContactCard)
            .await
            .unwrap_or_default();
        let mut out = SetOutcome::default();

        if let Some(creates) = args.get("create").and_then(Value::as_object) {
            for (cid, spec) in creates {
                match self.contact_create(account_id, rt, spec).await {
                    Ok(id) => {
                        out.created.insert(cid.clone(), json!({ "id": id }));
                    }
                    Err(e) => {
                        out.not_created
                            .insert(cid.clone(), set_error("invalidProperties", e));
                    }
                }
            }
        }
        if let Some(updates) = args.get("update").and_then(Value::as_object) {
            for (id, patch) in updates {
                match self.contact_update(account_id, rt, id, patch).await {
                    Ok(()) => {
                        out.updated.insert(id.clone(), Value::Null);
                    }
                    Err(e) => {
                        out.not_updated
                            .insert(id.clone(), set_error("serverFail", e));
                    }
                }
            }
        }
        if let Some(destroys) = args.get("destroy").and_then(Value::as_array) {
            for id in destroys.iter().filter_map(Value::as_str) {
                match self.contact_destroy(account_id, rt, id).await {
                    Ok(()) => out.destroyed.push(json!(id)),
                    Err(e) => {
                        out.not_destroyed
                            .insert(id.to_string(), set_error("serverFail", e));
                    }
                }
            }
        }

        let new_state = self
            .pim_type_state(account_id, ChangeType::ContactCard)
            .await
            .unwrap_or_default();
        self.broadcast_state(account_id).await;
        out.into_response(account_id, &old_state, &new_state)
    }

    async fn contact_create(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        spec: &Value,
    ) -> Result<String> {
        let book_id = match spec.get("addressBookId").and_then(Value::as_str) {
            Some(b) => b.to_string(),
            None => self.ensure_default_address_book(account_id).await?,
        };
        let id = gen_id("contact");
        let uid = spec
            .get("uid")
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
            .map(String::from)
            .unwrap_or_else(|| format!("{}@mailwoman.local", gen_token()));
        let mut json = spec.clone();
        if let Some(obj) = json.as_object_mut() {
            obj.remove(VCARD_EXTRA);
        }
        self.persist_contact(account_id, &book_id, &id, &uid, json, None, Some(rt))
            .await?;
        self.record_pim_change(account_id, ChangeType::ContactCard, &id, ChangeOp::Created)
            .await?;
        Ok(id)
    }

    async fn contact_update(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        id: &str,
        patch: &Value,
    ) -> Result<()> {
        let row = self
            .owned_contact(account_id, id)
            .await?
            .ok_or_else(|| EngineError::Protocol(format!("unknown contact {id}")))?;
        let mut json = contact_row_to_json(&row);
        if let (Some(t), Some(p)) = (json.as_object_mut(), patch.as_object()) {
            for (k, v) in p {
                if k != VCARD_EXTRA {
                    t.insert(k.clone(), v.clone());
                }
            }
        }
        self.persist_contact(
            account_id,
            &row.address_book_id,
            id,
            &row.uid,
            json,
            row.etag.clone(),
            Some(rt),
        )
        .await?;
        self.record_pim_change(account_id, ChangeType::ContactCard, id, ChangeOp::Updated)
            .await?;
        Ok(())
    }

    async fn contact_destroy(&self, account_id: &str, rt: &AccountRuntime, id: &str) -> Result<()> {
        let row = self
            .owned_contact(account_id, id)
            .await?
            .ok_or_else(|| EngineError::Protocol(format!("unknown contact {id}")))?;
        if let Some(book) = self
            .owned_address_book(account_id, &row.address_book_id)
            .await?
            && let Some(url) = book.carddav_url.clone()
        {
            let href = match self.store().contact_href(id).await? {
                Some(h) => h,
                None => resource_href(&url, &row.uid, "vcf"),
            };
            let href = super::sync::resource_url(rt, &url, &href)?;
            self.carddav_delete(rt, &href, row.etag.as_deref()).await?;
        }
        self.store().delete_contact(id).await?;
        self.record_pim_change(account_id, ChangeType::ContactCard, id, ChangeOp::Destroyed)
            .await?;
        Ok(())
    }

    /// Emit + persist a contact from its projection, pushing to CardDAV when the
    /// book is DAV-backed. Shared by create/update/import/merge.
    #[allow(clippy::too_many_arguments)]
    pub(crate) async fn persist_contact(
        &self,
        account_id: &str,
        book_id: &str,
        id: &str,
        uid: &str,
        json: Value,
        prior_etag: Option<String>,
        push_rt: Option<&AccountRuntime>,
    ) -> Result<()> {
        self.persist_contact_with(
            account_id, book_id, id, uid, json, prior_etag, push_rt, None,
        )
        .await
    }

    /// [`Engine::persist_contact`], or the sync pull's adoption of the server's
    /// card (`server`): its body is stored verbatim as `vcard_raw` and its href
    /// recorded. A local edit of a card the server named is merged into the
    /// stored card before the PUT ([`super::sync::merge_vcard`]), so `PHOTO`,
    /// `URL`, `X-*` and the other properties the projection does not model are
    /// not lost (t28-e19).
    #[allow(clippy::too_many_arguments)]
    pub(crate) async fn persist_contact_with(
        &self,
        account_id: &str,
        book_id: &str,
        id: &str,
        uid: &str,
        mut json: Value,
        prior_etag: Option<String>,
        push_rt: Option<&AccountRuntime>,
        server: Option<super::sync::ServerCopy<'_>>,
    ) -> Result<()> {
        if self
            .owned_address_book(account_id, book_id)
            .await?
            .is_none()
        {
            return Err(EngineError::Protocol("unknown address book".into()));
        }
        if let Some(groups) = json.get("groupIds") {
            let groups = groups
                .as_array()
                .ok_or_else(|| EngineError::Protocol("groupIds must be an array".into()))?;
            for group in groups {
                let id = group
                    .as_str()
                    .ok_or_else(|| EngineError::Protocol("invalid group ID".into()))?;
                if self.owned_contact_group(account_id, id).await?.is_none() {
                    return Err(EngineError::Protocol("unknown contact group".into()));
                }
            }
        }
        set_str(&mut json, "id", id);
        set_str(&mut json, "addressBookId", book_id);
        set_str(&mut json, "uid", uid);

        let emitted = mw_ics::emit_vcard(&json).map_err(super::events::ics_err)?;
        let mut canonical = mw_ics::parse_vcard(emitted.as_bytes())
            .map_err(super::events::ics_err)?
            .into_iter()
            .next()
            .map(|p| p.json)
            .unwrap_or(json.clone());
        set_str(&mut canonical, "id", id);
        set_str(&mut canonical, "addressBookId", book_id);
        set_str(&mut canonical, "uid", uid);
        // Carry the engine-owned fields the vCard does not hold.
        let is_favorite = json
            .get("isFavorite")
            .and_then(Value::as_bool)
            .unwrap_or(false);
        set_json(&mut canonical, "isFavorite", json!(is_favorite));
        if let Some(g) = json.get("groupIds").cloned() {
            set_json(&mut canonical, "groupIds", g);
        }
        let photo_blob_id = json
            .get("photoBlobId")
            .and_then(Value::as_str)
            .map(String::from);
        set_json(&mut canonical, "photoBlobId", json!(photo_blob_id));

        let mut vcard_raw = server.map_or_else(|| emitted.clone(), |s| s.body.to_string());
        let mut pushed_href: Option<String> = None;
        let mut etag = prior_etag.clone();
        if server.is_none()
            && let Some(rt) = push_rt
            && let Some(book) = self.owned_address_book(account_id, book_id).await?
            && let Some(url) = book.carddav_url.clone()
        {
            let stored_href = self.store().contact_href(id).await?;
            if stored_href.is_some()
                && let Some(prev) = self.owned_contact(account_id, id).await?
            {
                vcard_raw = super::sync::merge_vcard(&prev.vcard_raw, &emitted);
            }
            let href = stored_href.unwrap_or_else(|| resource_href(&url, uid, "vcf"));
            let href = super::sync::resource_url(rt, &url, &href)?;
            match self
                .carddav_put(rt, &href, &vcard_raw, prior_etag.as_deref())
                .await
            {
                Ok(new_etag) => {
                    etag = new_etag;
                    pushed_href = Some(href);
                }
                Err(e) => return Err(e),
            }
        }
        set_json(
            &mut canonical,
            "etag",
            etag.clone().map(Value::String).unwrap_or(Value::Null),
        );

        let full_name = full_name_of(&canonical);
        let row = ContactRow {
            id: id.to_string(),
            address_book_id: book_id.to_string(),
            uid: uid.to_string(),
            etag,
            vcard_raw,
            json: serde_json::to_vec(&canonical).ok(),
            full_name,
            is_favorite,
            photo_blob_id,
            pgp_key: json.get("pgpKey").and_then(Value::as_str).map(String::from),
            smime_cert: json
                .get("smimeCert")
                .and_then(Value::as_str)
                .map(String::from),
        };
        self.store().upsert_contact(&row).await?;
        if let Some(href) = server.map(|s| s.href).or(pushed_href.as_deref()) {
            self.store().set_contact_href(id, Some(href)).await?;
        }
        Ok(())
    }

    pub(crate) async fn contact_query(&self, account_id: &str, args: &Value) -> Value {
        let state = self
            .pim_type_state(account_id, ChangeType::ContactCard)
            .await
            .unwrap_or_default();
        match self.contact_query_ids(account_id, args).await {
            Ok(ids) => query_response(account_id, &state, ids),
            Err(e) => server_fail(e),
        }
    }

    async fn contact_query_ids(&self, account_id: &str, args: &Value) -> Result<Vec<String>> {
        let filter = args.get("filter").cloned().unwrap_or(Value::Null);
        let book_id = filter.get("addressBookId").and_then(Value::as_str);
        let want_favorite = filter.get("isFavorite").and_then(Value::as_bool);
        let in_group = filter.get("groupId").and_then(Value::as_str);
        let text = filter
            .get("text")
            .and_then(Value::as_str)
            .map(str::to_lowercase);

        let books = self.store().list_address_books(account_id).await?;
        let mut ids = Vec::new();
        for book in &books {
            if let Some(b) = book_id
                && book.id != b
            {
                continue;
            }
            for c in self.store().list_contacts(&book.id).await? {
                if let Some(fav) = want_favorite
                    && c.is_favorite != fav
                {
                    continue;
                }
                if let Some(q) = &text
                    && !c.full_name.to_lowercase().contains(q)
                    && !searchable_vcard(&c.vcard_raw).to_lowercase().contains(q)
                {
                    continue;
                }
                if let Some(gid) = in_group
                    && !contact_in_group(&c, gid)
                {
                    continue;
                }
                ids.push(c.id);
            }
        }
        Ok(ids)
    }

    pub(crate) async fn contact_query_changes(&self, account_id: &str, args: &Value) -> Value {
        let since = args
            .get("sinceQueryState")
            .and_then(Value::as_str)
            .unwrap_or("0");
        let new_state = self
            .pim_type_state(account_id, ChangeType::ContactCard)
            .await
            .unwrap_or_default();
        let ids = self
            .contact_query_ids(account_id, args)
            .await
            .unwrap_or_default();
        let removed = self
            .build_pim_changes(account_id, ChangeType::ContactCard, since)
            .await
            .map(|c| c.destroyed)
            .unwrap_or_default();
        let added: Vec<Value> = ids
            .iter()
            .enumerate()
            .map(|(i, id)| json!({ "id": id, "index": i }))
            .collect();
        json!({
            "accountId": account_id,
            "oldQueryState": since,
            "newQueryState": new_state,
            "total": ids.len(),
            "removed": removed,
            "added": added,
        })
    }

    // ── ContactCard/{import,export,merge,autocomplete} ───────────────────────

    pub(crate) async fn contact_import(
        &self,
        account_id: &str,
        rt: &AccountRuntime,
        args: &Value,
    ) -> Value {
        let blob = args.get("blob").and_then(Value::as_str).unwrap_or_default();
        let cards = if blob.contains("BEGIN:VCARD") {
            match mw_ics::parse_vcard(blob.as_bytes()) {
                Ok(v) => v.into_iter().map(|p| p.json).collect(),
                Err(e) => return server_fail(super::events::ics_err(e)),
            }
        } else {
            parse_csv_contacts(blob)
        };
        let book_id = match args.get("addressBookId").and_then(Value::as_str) {
            Some(b) => b.to_string(),
            None => match self.ensure_default_address_book(account_id).await {
                Ok(b) => b,
                Err(e) => return server_fail(e),
            },
        };
        let mut created = Vec::new();
        for card in cards {
            let uid = card
                .get("uid")
                .and_then(Value::as_str)
                .filter(|s| !s.is_empty())
                .map(String::from)
                .unwrap_or_else(|| format!("{}@mailwoman.local", gen_token()));
            let id = gen_id("contact");
            match self
                .persist_contact(account_id, &book_id, &id, &uid, card, None, Some(rt))
                .await
            {
                Ok(()) => {
                    let _ = self
                        .record_pim_change(
                            account_id,
                            ChangeType::ContactCard,
                            &id,
                            ChangeOp::Created,
                        )
                        .await;
                    created.push(id);
                }
                Err(e) => tracing::warn!("contact import skipped one: {e}"),
            }
        }
        self.broadcast_state(account_id).await;
        json!({ "accountId": account_id, "imported": created.clone(), "count": created.len() })
    }

    pub(crate) async fn contact_export(&self, account_id: &str, args: &Value) -> Value {
        let ids = match wanted_ids(args) {
            Some(ids) => ids,
            None => self.all_contact_ids(account_id).await.unwrap_or_default(),
        };
        let format = args
            .get("format")
            .and_then(Value::as_str)
            .unwrap_or("vcard");
        let mut rows = Vec::new();
        for id in &ids {
            if let Ok(Some(r)) = self.owned_contact(account_id, id).await {
                rows.push(r);
            }
        }
        let blob = if format == "csv" {
            let mut out = String::from("full_name,email\n");
            for r in &rows {
                let email = contact_row_to_json(r)
                    .get("emails")
                    .and_then(Value::as_array)
                    .and_then(|a| a.first())
                    .and_then(|e| e.get("value"))
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .to_string();
                out.push_str(&format!(
                    "{},{}\n",
                    csv_escape(&r.full_name),
                    csv_escape(&email)
                ));
            }
            out
        } else {
            rows.iter().map(|r| r.vcard_raw.clone()).collect::<String>()
        };
        json!({ "accountId": account_id, "blob": blob, "format": format })
    }

    /// Merge duplicate contacts into one card (§2.2, plan risk #9).
    ///
    /// # Two request shapes, and they are NOT aliases
    ///
    /// They differ in **which card survives** and in **what the response looks
    /// like**. Both divergences are deliberate back-compat, not oversights, and
    /// `crates/mw-engine/tests/pim.rs` asserts each of them — a "tidy-up" that
    /// unifies the two paths will fail those tests rather than silently change
    /// behaviour for existing callers.
    ///
    /// | | `{keepId, mergeIds}` | `{ids}` *(deprecated)* |
    /// |---|---|---|
    /// | survivor | **the card named by `keepId`**, keeping its id, uid and etag | a **new** card |
    /// | tombstoned | only `mergeIds` | **every** source, `ids[0]` included |
    /// | `merged` | the survivor as a full **card object** | the new card's **id string** |
    /// | also returns | `keptId`, `destroyed`, `tombstoned` | `destroyed`, `tombstoned` |
    ///
    /// **`{keepId, mergeIds}` is the shape to use.** It is what the shipped web
    /// client sends (`apps/web/src/modules/contacts/api.ts`) and what its
    /// `ContactMergeResponse` is typed for — it patches `merged` straight into
    /// the `keepId` slot in its store, so a bare id string there would put a
    /// string where a card belongs.
    ///
    /// **`{ids}` is deprecated** and kept only because direct JMAP callers and
    /// the engine's own older tests speak it. Prefer `{keepId, mergeIds}`; new
    /// callers should not use `{ids}`. It is not scheduled for removal, and if
    /// it ever is, that is a contract change rather than a cleanup.
    ///
    /// `keepId` wins if a request carries both.
    ///
    /// Either way the sources are tombstoned with a `destroyed` op in the change
    /// log — reversible, never an in-place overwrite of a card the caller did
    /// not name. `destroyed` is the JMAP-conventional name and is reported by
    /// both shapes; `tombstoned` is the original name, kept alongside it.
    ///
    /// # Known limit: on a CardDAV-backed book, a merge is local only
    ///
    /// **Neither shape changes anything on the server.** Both pass
    /// `push_rt = None` to [`Engine::persist_contact`], whose CardDAV `PUT` is
    /// gated on that argument, and both tombstone by calling
    /// `store().delete_contact` directly rather than going through
    /// [`Engine::contact_destroy`], which is where the CardDAV `DELETE` lives.
    /// So the survivor's new content is never pushed and the merged-away cards
    /// are never removed upstream — a second client, or this one after a full
    /// resync, still sees the duplicates.
    ///
    /// This is **pre-existing** and was not introduced when the `{keepId,
    /// mergeIds}` shape was added; it is recorded here rather than fixed
    /// because repairing it is a sync-semantics change, not a contract repair.
    /// Tracked for 26.21.
    ///
    /// A previous version of this comment said *"an explicit re-sync
    /// propagates"*. That is wrong in **direction**: `sync_pim` calls
    /// `pull_address_book`, which pulls from the server, so a re-sync cannot
    /// carry a local merge outward. **Not verified**: what a *full* resync does
    /// when the sync token is absent or expired — the pull is token-delta based,
    /// so an incremental sync sees nothing, but whether a tokenless resync
    /// re-creates the merged-away cards locally was not checked.
    pub(crate) async fn contact_merge(&self, account_id: &str, args: &Value) -> Value {
        match args.get("keepId").and_then(Value::as_str) {
            Some(keep) if !keep.is_empty() => self.contact_merge_into(account_id, keep, args).await,
            _ => self.contact_merge_new_card(account_id, args).await,
        }
    }

    /// `{keepId, mergeIds}`: fold the duplicates into the kept card, in place.
    async fn contact_merge_into(&self, account_id: &str, keep_id: &str, args: &Value) -> Value {
        let requested: Vec<String> = args
            .get("mergeIds")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(Value::as_str)
                    .map(String::from)
                    .collect()
            })
            .unwrap_or_default();
        let mut merge_ids: Vec<String> = Vec::new();
        for id in requested {
            // A caller that lists the kept card among the merged ones must not
            // end up tombstoning the survivor.
            if id != keep_id && !merge_ids.contains(&id) {
                merge_ids.push(id);
            }
        }
        if merge_ids.is_empty() {
            return server_fail("ContactCard/merge requires keepId and at least one other id");
        }
        let keep_row = match self.owned_contact(account_id, keep_id).await {
            Ok(Some(r)) => r,
            Ok(None) => return server_fail(format!("unknown contact {keep_id}")),
            Err(e) => return server_fail(e),
        };
        // The survivor keeps its id, its uid and its etag. That is what would
        // make a future CardDAV push an update to the existing resource rather
        // than a create — but no push happens on this path today; see the
        // `contact_merge` note on DAV-backed books.
        let book_id = keep_row.address_book_id.clone();
        let uid = keep_row.uid.clone();
        let prior_etag = keep_row.etag.clone();
        // The kept card leads: `merge_cards` folds every later card onto the first.
        let mut sources = vec![keep_row];
        for id in &merge_ids {
            match self.owned_contact(account_id, id).await {
                Ok(Some(r)) => sources.push(r),
                Ok(None) => return server_fail(format!("unknown contact {id}")),
                Err(e) => return server_fail(e),
            }
        }
        let merged = merge_cards(&sources.iter().map(contact_row_to_json).collect::<Vec<_>>());
        // `push_rt = None`: no CardDAV push. See the `contact_merge` note.
        if let Err(e) = self
            .persist_contact(
                account_id, &book_id, keep_id, &uid, merged, prior_etag, None,
            )
            .await
        {
            return server_fail(e);
        }
        let _ = self
            .record_pim_change(
                account_id,
                ChangeType::ContactCard,
                keep_id,
                ChangeOp::Updated,
            )
            .await;
        // Tombstone only the merged-away sources.
        for id in &merge_ids {
            let _ = self.store().delete_contact(id).await;
            let _ = self
                .record_pim_change(account_id, ChangeType::ContactCard, id, ChangeOp::Destroyed)
                .await;
        }
        self.broadcast_state(account_id).await;
        // Read the survivor back rather than echoing what we meant to write, so
        // the card returned is the one that is actually stored — vCard round-trip
        // and all.
        let card = match self.owned_contact(account_id, keep_id).await {
            Ok(Some(r)) => contact_card_json(&r),
            Ok(None) => return server_fail(format!("merged contact {keep_id} is missing")),
            Err(e) => return server_fail(e),
        };
        json!({
            "accountId": account_id,
            "merged": card,
            "keptId": keep_id,
            "destroyed": merge_ids.clone(),
            "tombstoned": merge_ids,
        })
    }

    /// `{ids}`: the **deprecated** original shape — a new card, and every source
    /// tombstoned including `ids[0]`. Behaviour deliberately unchanged; see
    /// [`Engine::contact_merge`] for why the two shapes differ.
    async fn contact_merge_new_card(&self, account_id: &str, args: &Value) -> Value {
        let ids: Vec<String> = args
            .get("ids")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(Value::as_str)
                    .map(String::from)
                    .collect()
            })
            .unwrap_or_default();
        if ids.len() < 2 {
            return server_fail("ContactCard/merge requires at least two ids");
        }
        let mut sources = Vec::new();
        for id in &ids {
            match self.owned_contact(account_id, id).await {
                Ok(Some(r)) => sources.push(r),
                Ok(None) => return server_fail(format!("unknown contact {id}")),
                Err(e) => return server_fail(e),
            }
        }
        let book_id = sources[0].address_book_id.clone();
        let merged = merge_cards(&sources.iter().map(contact_row_to_json).collect::<Vec<_>>());
        let new_id = gen_id("contact");
        let uid = format!("{}@mailwoman.local", gen_token());
        // `push_rt = None`: no CardDAV push. See the `contact_merge` note.
        if let Err(e) = self
            .persist_contact(account_id, &book_id, &new_id, &uid, merged, None, None)
            .await
        {
            return server_fail(e);
        }
        let _ = self
            .record_pim_change(
                account_id,
                ChangeType::ContactCard,
                &new_id,
                ChangeOp::Created,
            )
            .await;
        // Tombstone the sources.
        for id in &ids {
            let _ = self.store().delete_contact(id).await;
            let _ = self
                .record_pim_change(account_id, ChangeType::ContactCard, id, ChangeOp::Destroyed)
                .await;
        }
        self.broadcast_state(account_id).await;
        json!({
            "accountId": account_id,
            "merged": new_id,
            "destroyed": ids.clone(),
            "tombstoned": ids,
        })
    }

    /// Prefix/substring autocomplete for Compose recipient completion (§2.2),
    /// ranked favorite-first by the store.
    pub(crate) async fn contact_autocomplete(&self, account_id: &str, args: &Value) -> Value {
        let prefix = args
            .get("prefix")
            .and_then(Value::as_str)
            .unwrap_or_default();
        let limit = args.get("limit").and_then(Value::as_i64).unwrap_or(10);
        let mut rows = match self
            .store()
            .autocomplete_contacts(account_id, prefix, limit)
            .await
        {
            Ok(v) => v,
            Err(e) => return server_fail(e),
        };
        // The store matches anywhere in the stored card, embedded media
        // included; a row found only there is not a match. This runs after the
        // store's `limit`, so such rows can make the list shorter than `limit`.
        let needle = prefix.to_lowercase();
        rows.retain(|r| {
            r.full_name.to_lowercase().contains(&needle)
                || searchable_vcard(&r.vcard_raw)
                    .to_lowercase()
                    .contains(&needle)
        });
        let list: Vec<Value> = rows
            .iter()
            .map(|r| {
                // Skip unrelated fields (especially inline media) without
                // rebuilding a complete editable card for every keystroke.
                #[derive(serde::Deserialize)]
                struct Recipient {
                    #[serde(default)]
                    emails: Value,
                }
                let emails = r
                    .json
                    .as_deref()
                    .and_then(|data| serde_json::from_slice::<Recipient>(data).ok())
                    .map(|recipient| recipient.emails)
                    .unwrap_or_else(|| {
                        contact_row_to_json(r)
                            .get("emails")
                            .cloned()
                            .unwrap_or_default()
                    });
                let email = emails
                    .as_array()
                    .and_then(|a| a.first())
                    .and_then(|e| e.get("value"))
                    .and_then(Value::as_str)
                    .unwrap_or("");
                json!({
                    "id": r.id,
                    "name": r.full_name,
                    "email": email,
                    "isFavorite": r.is_favorite,
                })
            })
            .collect();
        json!({ "accountId": account_id, "list": list })
    }

    // ── ContactGroup/{get,set} ───────────────────────────────────────────────

    pub(crate) async fn contact_group_get(&self, account_id: &str, args: &Value) -> Value {
        let state = self
            .pim_type_state(account_id, ChangeType::ContactGroup)
            .await
            .unwrap_or_default();
        let books = match self.store().list_address_books(account_id).await {
            Ok(v) => v,
            Err(e) => return server_fail(e),
        };
        let wanted = wanted_ids(args);
        let mut list = Vec::new();
        let mut found = Vec::new();
        for book in &books {
            let groups = self
                .store()
                .list_contact_groups(&book.id)
                .await
                .unwrap_or_default();
            for g in &groups {
                if let Some(ids) = &wanted
                    && !ids.contains(&g.id)
                {
                    continue;
                }
                found.push(g.id.clone());
                list.push(contact_group_to_json(g));
            }
        }
        let not_found = match &wanted {
            Some(ids) => ids
                .iter()
                .filter(|id| !found.contains(id))
                .map(|id| json!(id))
                .collect(),
            None => Vec::new(),
        };
        get_response(account_id, &state, list, not_found)
    }

    pub(crate) async fn contact_group_set(&self, account_id: &str, args: &Value) -> Value {
        let old_state = self
            .pim_type_state(account_id, ChangeType::ContactGroup)
            .await
            .unwrap_or_default();
        let mut out = SetOutcome::default();

        if let Some(creates) = args.get("create").and_then(Value::as_object) {
            for (cid, spec) in creates {
                let book_id = match spec.get("addressBookId").and_then(Value::as_str) {
                    Some(b) => b.to_string(),
                    None => match self.ensure_default_address_book(account_id).await {
                        Ok(b) => b,
                        Err(e) => {
                            out.not_created
                                .insert(cid.clone(), set_error("serverFail", e));
                            continue;
                        }
                    },
                };
                if !matches!(
                    self.owned_address_book(account_id, &book_id).await,
                    Ok(Some(_))
                ) {
                    out.not_created.insert(
                        cid.clone(),
                        set_error("invalidProperties", "unknown address book"),
                    );
                    continue;
                }
                if let Err(e) = self.validate_group_members(account_id, spec).await {
                    out.not_created
                        .insert(cid.clone(), set_error("invalidProperties", e));
                    continue;
                }
                let id = gen_id("group");
                let row = ContactGroupRow {
                    id: id.clone(),
                    address_book_id: book_id,
                    name: spec
                        .get("name")
                        .and_then(Value::as_str)
                        .unwrap_or("Group")
                        .to_string(),
                    member_ids_json: array_str(spec, "memberIds"),
                };
                match self.store().upsert_contact_group(&row).await {
                    Ok(()) => {
                        let _ = self
                            .record_pim_change(
                                account_id,
                                ChangeType::ContactGroup,
                                &id,
                                ChangeOp::Created,
                            )
                            .await;
                        out.created.insert(cid.clone(), json!({ "id": id }));
                    }
                    Err(e) => {
                        out.not_created
                            .insert(cid.clone(), set_error("serverFail", e));
                    }
                }
            }
        }
        if let Some(updates) = args.get("update").and_then(Value::as_object) {
            for (id, patch) in updates {
                match self.contact_group_update(account_id, id, patch).await {
                    Ok(()) => {
                        out.updated.insert(id.clone(), Value::Null);
                    }
                    Err(e) => {
                        out.not_updated
                            .insert(id.clone(), set_error("serverFail", e));
                    }
                }
            }
        }
        if let Some(destroys) = args.get("destroy").and_then(Value::as_array) {
            for id in destroys.iter().filter_map(Value::as_str) {
                if !matches!(self.owned_contact_group(account_id, id).await, Ok(Some(_))) {
                    out.not_destroyed.insert(
                        id.to_string(),
                        set_error("notFound", "unknown contact group"),
                    );
                    continue;
                }
                match self.store().delete_contact_group(id).await {
                    Ok(()) => {
                        let _ = self
                            .record_pim_change(
                                account_id,
                                ChangeType::ContactGroup,
                                id,
                                ChangeOp::Destroyed,
                            )
                            .await;
                        out.destroyed.push(json!(id));
                    }
                    Err(e) => {
                        out.not_destroyed
                            .insert(id.to_string(), set_error("serverFail", e));
                    }
                }
            }
        }

        let new_state = self
            .pim_type_state(account_id, ChangeType::ContactGroup)
            .await
            .unwrap_or_default();
        self.broadcast_state(account_id).await;
        out.into_response(account_id, &old_state, &new_state)
    }

    async fn contact_group_update(&self, account_id: &str, id: &str, patch: &Value) -> Result<()> {
        self.validate_group_members(account_id, patch).await?;
        let mut row = self
            .owned_contact_group(account_id, id)
            .await?
            .ok_or_else(|| EngineError::Protocol(format!("unknown contact group {id}")))?;
        if let Some(v) = patch.get("name").and_then(Value::as_str) {
            row.name = v.to_string();
        }
        if patch.get("memberIds").is_some() {
            row.member_ids_json = array_str(patch, "memberIds");
        }
        self.store().upsert_contact_group(&row).await?;
        self.record_pim_change(account_id, ChangeType::ContactGroup, id, ChangeOp::Updated)
            .await?;
        Ok(())
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    pub(crate) async fn all_contact_ids(&self, account_id: &str) -> Result<Vec<String>> {
        let books = self.store().list_address_books(account_id).await?;
        let mut ids = Vec::new();
        for book in &books {
            for c in self.store().list_contacts(&book.id).await? {
                ids.push(c.id);
            }
        }
        Ok(ids)
    }

    /// Ensure an address book exists, returning the id of the default one, else
    /// the first, else of a freshly-created one. Creation is serialised the way
    /// `ensure_default_calendar` explains: the lookup is repeated under
    /// [`Engine::default_collections_lock`], the id stays random, the lock is
    /// per process, and existing duplicates are not merged.
    pub(crate) async fn ensure_default_address_book(&self, account_id: &str) -> Result<String> {
        let existing = |books: &[AddressBookRow]| {
            books
                .iter()
                .find(|b| b.is_default)
                .or_else(|| books.first())
                .map(|b| b.id.clone())
        };
        if let Some(id) = existing(&self.store().list_address_books(account_id).await?) {
            return Ok(id);
        }
        let _creating = self.default_collections_lock().lock().await;
        if let Some(id) = existing(&self.store().list_address_books(account_id).await?) {
            return Ok(id);
        }
        let id = gen_id("ab");
        let row = AddressBookRow {
            id: id.clone(),
            account_id: account_id.to_string(),
            name: "Contacts".to_string(),
            is_default: true,
            carddav_url: None,
            sync_token: None,
            ctag: None,
        };
        self.store().upsert_address_book(&row).await?;
        self.record_pim_change(account_id, ChangeType::AddressBook, &id, ChangeOp::Created)
            .await?;
        Ok(id)
    }
}

// ── free helpers ─────────────────────────────────────────────────────────────

fn set_str(json: &mut Value, key: &str, val: &str) {
    if let Some(obj) = json.as_object_mut() {
        obj.insert(key.to_string(), Value::String(val.to_string()));
    }
}

fn set_json(json: &mut Value, key: &str, val: Value) {
    if let Some(obj) = json.as_object_mut() {
        obj.insert(key.to_string(), val);
    }
}

fn array_str(spec: &Value, key: &str) -> String {
    spec.get(key)
        .filter(|v| v.is_array())
        .map(|v| v.to_string())
        .unwrap_or_else(|| "[]".to_string())
}

/// The display name for a projection: `name.full`, else `given surname`.
fn full_name_of(json: &Value) -> String {
    let name = json.get("name").cloned().unwrap_or(Value::Null);
    let full = name
        .get("full")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_string();
    if !full.is_empty() {
        return full;
    }
    let given = name.get("given").and_then(Value::as_str).unwrap_or("");
    let surname = name.get("surname").and_then(Value::as_str).unwrap_or("");
    format!("{given} {surname}").trim().to_string()
}

fn contact_in_group(c: &ContactRow, group_id: &str) -> bool {
    contact_row_to_json(c)
        .get("groupIds")
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_str).any(|g| g == group_id))
        .unwrap_or(false)
}

/// The content lines of a stored card that a text query is matched against:
/// all of them except embedded media. A `PHOTO`, `LOGO` or `SOUND` value is
/// base64 or a URL, and a short query would match it by accident.
fn searchable_vcard(vcard_raw: &str) -> String {
    vcard_raw
        .lines()
        .filter(|l| {
            let name = l.split([':', ';']).next().unwrap_or_default();
            let name = name.rsplit('.').next().unwrap_or_default();
            !["PHOTO", "LOGO", "SOUND"]
                .iter()
                .any(|media| name.eq_ignore_ascii_case(media))
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// The §2.1 `ContactCard` a client is given for a row: [`contact_row_to_json`]
/// without [`VCARD_EXTRA`]. Those lines can hold an inline photo, and a client
/// has no use for them; they stay with the stored card.
fn contact_card_json(row: &ContactRow) -> Value {
    let mut json = contact_row_to_json(row);
    if let Some(obj) = json.as_object_mut() {
        obj.remove(VCARD_EXTRA);
    }
    json
}

/// The stored projection for a row, patched with the row identity + the
/// engine-owned favorite/photo/etag/key columns. This is what a save starts
/// from, so it includes [`VCARD_EXTRA`]; use [`contact_card_json`] for anything
/// that leaves the engine.
fn contact_row_to_json(row: &ContactRow) -> Value {
    let mut json = row
        .json
        .as_ref()
        .and_then(|b| serde_json::from_slice::<Value>(b).ok())
        .or_else(|| {
            mw_ics::parse_vcard(row.vcard_raw.as_bytes())
                .ok()
                .and_then(|v| v.into_iter().next())
                .map(|p| p.json)
        })
        .unwrap_or_else(|| json!({}));
    set_str(&mut json, "id", &row.id);
    set_str(&mut json, "addressBookId", &row.address_book_id);
    set_str(&mut json, "uid", &row.uid);
    set_json(&mut json, "isFavorite", json!(row.is_favorite));
    set_json(&mut json, "photoBlobId", json!(row.photo_blob_id));
    set_json(
        &mut json,
        "pgpKey",
        row.pgp_key
            .clone()
            .map(Value::String)
            .unwrap_or(Value::Null),
    );
    set_json(
        &mut json,
        "smimeCert",
        row.smime_cert
            .clone()
            .map(Value::String)
            .unwrap_or(Value::Null),
    );
    set_json(
        &mut json,
        "etag",
        row.etag.clone().map(Value::String).unwrap_or(Value::Null),
    );
    json
}

fn address_book_to_json(row: &AddressBookRow) -> Value {
    json!({
        "id": row.id,
        "name": row.name,
        "isDefault": row.is_default,
        "carddavUrl": row.carddav_url,
        "syncToken": row.sync_token,
    })
}

fn contact_group_to_json(row: &ContactGroupRow) -> Value {
    let members: Value = serde_json::from_str(&row.member_ids_json).unwrap_or_else(|_| json!([]));
    json!({
        "id": row.id,
        "addressBookId": row.address_book_id,
        "name": row.name,
        "memberIds": members,
    })
}

/// Merge N contact projections into one (§2.2): the first card's scalar fields
/// (name, kind, notes, photo, keys) win; emails / phones / online services are
/// unioned by value; organizations / titles / nicknames / group members /
/// addresses / anniversaries and the carried-over vCard lines are unioned as
/// whole entries; `isFavorite` is true if any source is favourited.
fn merge_cards(cards: &[Value]) -> Value {
    let mut out = cards.first().cloned().unwrap_or_else(|| json!({}));
    let obj = out.as_object_mut().expect("merged card object");
    // Union list fields across all sources.
    for card in cards {
        union_by_value(obj, card, "emails", "value");
        union_by_value(obj, card, "phones", "value");
        union_by_value(obj, card, "onlineServices", "value");
        union_scalars(obj, card, "organizations");
        union_scalars(obj, card, "titles");
        union_scalars(obj, card, "nicknames");
        union_scalars(obj, card, "members");
        union_entries(obj, card, "addresses");
        union_entries(obj, card, "anniversaries");
        union_entries(obj, card, VCARD_EXTRA);
        if card.get("isFavorite").and_then(Value::as_bool) == Some(true) {
            obj.insert("isFavorite".into(), json!(true));
        }
    }
    // A merged card is a fresh identity; drop stale per-source keys.
    obj.remove("etag");
    out
}

fn union_by_value(
    target: &mut serde_json::Map<String, Value>,
    src: &Value,
    key: &str,
    dedupe_on: &str,
) {
    let mut merged: Vec<Value> = target
        .get(key)
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let mut seen: Vec<String> = merged
        .iter()
        .filter_map(|e| e.get(dedupe_on).and_then(Value::as_str).map(String::from))
        .collect();
    for item in src.get(key).and_then(Value::as_array).into_iter().flatten() {
        let v = item
            .get(dedupe_on)
            .and_then(Value::as_str)
            .unwrap_or_default()
            .to_string();
        if !v.is_empty() && !seen.contains(&v) {
            seen.push(v);
            merged.push(item.clone());
        }
    }
    target.insert(key.to_string(), Value::Array(merged));
}

fn union_scalars(target: &mut serde_json::Map<String, Value>, src: &Value, key: &str) {
    let mut merged: Vec<Value> = target
        .get(key)
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let mut seen: Vec<String> = merged
        .iter()
        .filter_map(|v| v.as_str().map(String::from))
        .collect();
    for item in src.get(key).and_then(Value::as_array).into_iter().flatten() {
        if let Some(v) = item.as_str()
            && !seen.contains(&v.to_string())
        {
            seen.push(v.to_string());
            merged.push(item.clone());
        }
    }
    target.insert(key.to_string(), Value::Array(merged));
}

/// Append every entry of `src[key]` that `target[key]` does not already hold,
/// comparing whole entries.
fn union_entries(target: &mut serde_json::Map<String, Value>, src: &Value, key: &str) {
    let mut merged: Vec<Value> = target
        .get(key)
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    for item in src.get(key).and_then(Value::as_array).into_iter().flatten() {
        if !merged.contains(item) {
            merged.push(item.clone());
        }
    }
    target.insert(key.to_string(), Value::Array(merged));
}

/// Parse a minimal CSV (`full_name,email` header-detected) into projections.
fn parse_csv_contacts(csv: &str) -> Vec<Value> {
    let mut lines = csv.lines();
    let Some(header) = lines.next() else {
        return Vec::new();
    };
    let cols: Vec<String> = header.split(',').map(|c| c.trim().to_lowercase()).collect();
    let name_idx = cols
        .iter()
        .position(|c| c == "full_name" || c == "name" || c == "fn");
    let email_idx = cols.iter().position(|c| c == "email" || c == "e-mail");
    let mut out = Vec::new();
    for line in lines {
        if line.trim().is_empty() {
            continue;
        }
        let fields: Vec<&str> = line.split(',').map(str::trim).collect();
        let name = name_idx.and_then(|i| fields.get(i)).copied().unwrap_or("");
        let email = email_idx.and_then(|i| fields.get(i)).copied().unwrap_or("");
        let mut emails = Vec::new();
        if !email.is_empty() {
            emails.push(json!({ "context": "", "value": email, "pref": 0 }));
        }
        out.push(json!({
            "kind": "individual",
            "name": { "full": name, "given": "", "surname": "", "prefix": "", "suffix": "" },
            "emails": emails,
        }));
    }
    out
}

fn csv_escape(s: &str) -> String {
    if s.contains(',') || s.contains('"') {
        format!("\"{}\"", s.replace('"', "\"\""))
    } else {
        s.to_string()
    }
}
