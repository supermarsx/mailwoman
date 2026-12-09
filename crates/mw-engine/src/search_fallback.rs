//! A read-only search over stored sources while the publication index catches up.
use std::collections::HashMap;
use std::sync::{Arc, Mutex, Weak};

use mw_store::index_publication::{IndexPublicationMessage, IndexPublicationRequest};
use tokio::sync::{OnceCell, Semaphore, SemaphorePermit};

use crate::{Engine, EngineError, Result, attachment_metadata::AttachmentCorrection};

type Flight = OnceCell<Option<Arc<Snapshot>>>;

#[derive(Default)]
pub(crate) struct Flights(Mutex<HashMap<(String, u64, bool), Weak<Flight>>>);

pub(crate) struct Snapshot {
    pub(crate) index: Arc<mw_search::Index>,
    pub(crate) sources_missing: bool,
    pub(crate) bodies_missing: bool,
    _permit: Arc<SemaphorePermit<'static>>,
}

static SCANS: Semaphore = Semaphore::const_new(2);
const BATCH: usize = 64;
const SOURCE_LIMIT: u64 = 64 * 1024 * 1024;
const INDEX_REUSE_BATCH_BYTES: usize = 16 * 1024 * 1024;

fn search_error(error: impl std::fmt::Display) -> EngineError {
    EngineError::Protocol(format!("search fallback: {error}"))
}

impl Engine {
    /// The journal fence still orders reads behind ordinary in-flight writes.
    /// A fence refusal or an incomplete projection selects the source scan.
    pub(crate) async fn shared_content_index_ready(
        &self,
        account: &str,
        address: bool,
    ) -> Result<bool> {
        self.content_index_ready(account, address, false).await
    }

    /// When SQL will confirm folder membership or supply the top-level
    /// metadata set, fold the count into the response-state read. Bare
    /// account searches can already share that read with hit ownership.
    pub(crate) async fn content_index_ready(
        &self,
        account: &str,
        address: bool,
        share_response_state: bool,
    ) -> Result<bool> {
        if !self.fence_content_index(account).await {
            return Ok(false);
        }
        let frame = share_response_state
            .then(|| crate::request_scope::RequestFrame::current(account))
            .flatten()
            .filter(|frame| frame.get().is_none());
        let messages = if let Some(frame) = frame {
            match self
                .store()
                .session_state_counters_with_message_count(account)
                .await
            {
                Ok((counters, messages)) => {
                    frame.put(Arc::new(counters));
                    messages
                }
                Err(_) => self.store().count_account_messages(account).await?,
            }
        } else {
            self.store().count_account_messages(account).await?
        };
        Ok(self.content_index_covers(account, address, messages))
    }

    pub(crate) async fn fence_content_index(&self, account: &str) -> bool {
        if !self.index_allowed(account).await {
            self.search_ram.forget(account);
            return false;
        }
        self.index_rebuild.membership_verified(account)
            && !self.index_publication_poisoned()
            && self.index_read_fence(account).await.is_ok()
    }

    pub(crate) fn content_index_covers(&self, account: &str, address: bool, messages: u64) -> bool {
        let index = self.search();
        index
            .account_content_doc_count(account)
            .is_ok_and(|count| count == messages)
            && (!address
                || index
                    .account_address_doc_count(account)
                    .is_ok_and(|count| count == messages))
            && self.index_publisher.account_projection_is_idle(account)
    }

    /// Overlapping readers share one scan. The weak entry never serves as a
    /// cache for a later query after all current readers have left.
    pub(crate) async fn fallback_search_index(
        &self,
        account: &str,
        verify_attachments: bool,
    ) -> Result<Option<Arc<Snapshot>>> {
        let (generation, corrections) = self.attachment_repairs.snapshot(account);
        let key = (account.to_owned(), generation, verify_attachments);
        let flight = {
            let mut flights = self
                .search_fallback
                .0
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            flights.retain(|_, weak| weak.strong_count() != 0);
            if let Some(existing) = flights.get(&key).and_then(Weak::upgrade) {
                existing
            } else {
                let flight = Arc::new(Flight::new());
                flights.insert(key, Arc::downgrade(&flight));
                flight
            }
        };
        let snapshot = flight
            .get_or_try_init(|| {
                self.build_fallback_search_index(account, &corrections, verify_attachments)
            })
            .await?;
        Ok(
            if self.index_allowed(account).await && !self.index_paused(account).await {
                snapshot.clone()
            } else {
                None
            },
        )
    }

    async fn build_fallback_search_index(
        &self,
        account: &str,
        corrections: &HashMap<String, AttachmentCorrection>,
        verify_attachments: bool,
    ) -> Result<Option<Arc<Snapshot>>> {
        let permit = Arc::new(SCANS.acquire().await.map_err(search_error)?);
        if !self.index_allowed(account).await || self.index_paused(account).await {
            return Ok(None);
        }
        let (send, mut receive) = tokio::sync::mpsc::channel(2);
        let writer_permit = permit.clone();
        let writer = tokio::task::spawn_blocking(move || {
            let _permit = writer_permit;
            mw_search::Index::open_in_ram_from_documents(std::iter::from_fn(|| {
                receive.blocking_recv()
            }))
        });
        let mut sources_missing = false;
        let mut bodies_missing = false;
        let ids = self
            .store()
            .list_account_message_ids(account, i64::MAX, 0)
            .await?;
        for ids in ids.chunks(BATCH) {
            let requests = [IndexPublicationRequest {
                account_id: account.to_owned(),
                stable_ids: ids.to_vec(),
            }];
            let snapshot = self
                .store()
                .index_publication_snapshot(&requests, chrono::Utc::now().timestamp())
                .await?;
            if snapshot
                .account(account)
                .is_none_or(|row| !row.exists || row.zero_access || row.indexing_restricted)
            {
                return Ok(None);
            }
            let [request] = requests;
            let search = Arc::clone(self.search_handle());
            let mut candidates = tokio::task::spawn_blocking(move || {
                search.fetch_source_document_batch(
                    &request.account_id,
                    &request.stable_ids,
                    INDEX_REUSE_BATCH_BYTES,
                )
            })
            .await
            .ok()
            .and_then(std::result::Result::ok)
            .flatten();
            for id in ids {
                let Some(observation) = snapshot.message(account, id) else {
                    continue;
                };
                let current = match candidates.as_mut() {
                    Some(docs) => docs.remove(id),
                    None => self
                        .search()
                        .publication_document(account, id, u64::MAX, usize::MAX)
                        .ok()
                        .flatten(),
                };
                match self
                    .fallback_document(
                        account,
                        observation,
                        current,
                        corrections.get(id),
                        verify_attachments,
                    )
                    .await
                {
                    Ok(Some((doc, incomplete))) => {
                        if send.send(doc).await.is_err() {
                            let error = writer
                                .await
                                .map_err(search_error)?
                                .err()
                                .map_or_else(|| search_error("writer stopped"), search_error);
                            return Err(error);
                        }
                        bodies_missing |= incomplete;
                    }
                    Ok(None) => {}
                    Err(error)
                        if crate::maintenance::is_missing_index_source(&error)
                            || matches!(&error, EngineError::Protocol(message) if message.contains("source changed before index materialization")) =>
                    {
                        sources_missing = true;
                        tracing::debug!(%error, "search source unavailable during fallback");
                    }
                    Err(error) => return Err(error),
                }
            }
        }
        drop(send);
        let index = writer.await.map_err(search_error)?.map_err(search_error)?;
        Ok(Some(Arc::new(Snapshot {
            index: Arc::new(index),
            sources_missing,
            bodies_missing,
            _permit: permit,
        })))
    }

    async fn fallback_document(
        &self,
        account: &str,
        observation: &IndexPublicationMessage,
        current: Option<mw_search::IndexDoc>,
        correction: Option<&AttachmentCorrection>,
        verify_attachments: bool,
    ) -> Result<Option<(mw_search::IndexDoc, bool)>> {
        let Some(message) = observation.message.as_ref() else {
            return Ok(None);
        };
        let content = observation
            .content_blob_ref
            .clone()
            .unwrap_or_else(|| format!("envelope:{}", message.cache_revision));
        let correction = correction
            .filter(|value| observation.content_blob_ref.as_deref() == Some(value.blob.as_str()));
        let current = current.filter(|doc| {
            doc.account_id == account
                && doc.stable_id == message.stable_id
                && doc.source_content_ref.as_deref() == Some(content.as_str())
        });
        let (mut doc, incomplete) = match current {
            Some(doc)
                if !doc.content_incomplete
                    && doc.address_version >= 1
                    && doc.mime_search.is_some()
                    && message.internaldate.is_some()
                    && (!verify_attachments || correction.is_some()) =>
            {
                (doc, false)
            }
            other => {
                crate::index_publication::build_document(
                    self.store(),
                    observation,
                    SOURCE_LIMIT,
                    other.as_ref(),
                    &content,
                    true,
                )
                .await?
            }
        };
        crate::index_publication::patch_current(&mut doc, message, observation.meta.as_ref())?;
        if let Some(correction) = correction {
            doc.has_attachment = correction.has_attachment;
        }
        Ok(Some((doc, incomplete)))
    }
}
