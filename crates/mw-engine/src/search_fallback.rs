//! A read-only search over stored sources while the publication index catches up.
use std::collections::HashMap;
use std::sync::{Arc, Mutex, Weak};

use mw_store::index_publication::{IndexPublicationMessage, IndexPublicationRequest};
use tokio::sync::{OnceCell, Semaphore, SemaphorePermit};

use crate::{Engine, EngineError, Result};

type Flight = OnceCell<Option<Arc<Snapshot>>>;

#[derive(Default)]
pub(crate) struct Flights(Mutex<HashMap<String, Weak<Flight>>>);

pub(crate) struct Snapshot {
    pub(crate) index: Arc<mw_search::Index>,
    pub(crate) sources_missing: bool,
    pub(crate) bodies_missing: bool,
    _permit: Arc<SemaphorePermit<'static>>,
}

static SCANS: Semaphore = Semaphore::const_new(2);
const BATCH: usize = 64;
const SOURCE_LIMIT: u64 = 64 * 1024 * 1024;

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
        if !self.index_allowed(account).await {
            self.search_ram.forget(account);
            return Ok(false);
        }
        if self.index_publication_poisoned() || self.index_read_fence(account).await.is_err() {
            return Ok(false);
        }
        let messages = self.store().count_account_messages(account).await?;
        let index = self.search();
        Ok(index
            .account_doc_count(account)
            .is_ok_and(|count| count == messages)
            && (!address
                || index
                    .account_address_doc_count(account)
                    .is_ok_and(|count| count == messages)))
    }

    /// Overlapping readers share one scan. The weak entry never serves as a
    /// cache for a later query after all current readers have left.
    pub(crate) async fn fallback_search_index(
        &self,
        account: &str,
    ) -> Result<Option<Arc<Snapshot>>> {
        let flight = {
            let mut flights = self
                .search_fallback
                .0
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner);
            flights.retain(|_, weak| weak.strong_count() != 0);
            if let Some(existing) = flights.get(account).and_then(Weak::upgrade) {
                existing
            } else {
                let flight = Arc::new(Flight::new());
                flights.insert(account.to_owned(), Arc::downgrade(&flight));
                flight
            }
        };
        let snapshot = flight
            .get_or_try_init(|| self.build_fallback_search_index(account))
            .await?;
        Ok(
            if self.index_allowed(account).await && !self.index_paused(account).await {
                snapshot.clone()
            } else {
                None
            },
        )
    }

    async fn build_fallback_search_index(&self, account: &str) -> Result<Option<Arc<Snapshot>>> {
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
            for id in ids {
                let Some(observation) = snapshot.message(account, id) else {
                    continue;
                };
                match self.fallback_document(account, observation).await {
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
    ) -> Result<Option<(mw_search::IndexDoc, bool)>> {
        let Some(message) = observation.message.as_ref() else {
            return Ok(None);
        };
        let content = observation
            .content_blob_ref
            .clone()
            .unwrap_or_else(|| format!("envelope:{}", message.cache_revision));
        let current = self
            .search()
            .fetch_doc(&message.stable_id)
            .ok()
            .flatten()
            .filter(|doc| {
                doc.account_id == account
                    && doc.source_content_ref.as_deref() == Some(content.as_str())
            });
        let (mut doc, incomplete) = match current {
            Some(doc) if doc.address_version >= 1 && message.internaldate.is_some() => (doc, false),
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
        Ok(Some((doc, incomplete)))
    }
}
