//! One `POST /jmap/api` body as the feature guard read it (t121-p2).
//!
//! The feature guard (`feature_gate::guard`) reads and parses the body to find
//! the features a request needs; the handler (`jmap_api`) reads the same body
//! again. The guard leaves its reading in the request's extensions, and the
//! handler uses it only when the bytes it read are the guard's buffer (same
//! allocation, same length: `Bytes` are immutable, so the same buffer holds the
//! same bytes). Otherwise the handler parses its own bytes, as before. The parse
//! is `serde_json::from_slice` of those bytes either way, and the SHA-256 that
//! binds a declared read and the request-input frame to the body
//! (`published_guard_context::validate_parsed_body`,
//! `request_inputs::body_boundary`) is computed at most once per body.

use axum::body::Bytes;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::sync::OnceLock;

/// A JMAP request body, its parse, and its SHA-256 once something asks for it.
#[derive(Clone)]
pub(crate) struct JmapBody {
    bytes: Bytes,
    value: Option<Value>,
    digest: OnceLock<[u8; 32]>,
}

impl JmapBody {
    /// Parse `bytes` (`None`: not JSON).
    pub(crate) fn parse(bytes: Bytes) -> Self {
        let value = serde_json::from_slice(&bytes).ok();
        Self {
            bytes,
            value,
            digest: OnceLock::new(),
        }
    }

    pub(crate) fn bytes(&self) -> &Bytes {
        &self.bytes
    }

    pub(crate) fn value(&self) -> Option<&Value> {
        self.value.as_ref()
    }

    pub(crate) fn into_value(self) -> Option<Value> {
        self.value
    }

    /// SHA-256 of the bytes, computed on the first call.
    pub(crate) fn digest(&self) -> [u8; 32] {
        *self
            .digest
            .get_or_init(|| Sha256::digest(&self.bytes).into())
    }

    /// Whether `bytes` is this reading's buffer.
    pub(crate) fn reads(&self, bytes: &Bytes) -> bool {
        self.bytes.as_ptr() == bytes.as_ptr() && self.bytes.len() == bytes.len()
    }

    /// The handler's reading of `bytes`: the guard's `guarded` one when it read
    /// this very buffer, otherwise a fresh parse.
    pub(crate) fn for_handler(guarded: Option<Self>, bytes: Bytes) -> Self {
        match guarded {
            Some(read) if read.reads(&bytes) => read,
            _ => Self::parse(bytes),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;

    #[tokio::test]
    async fn the_handler_reuses_the_guard_reading_only_for_the_same_buffer() {
        let bytes = Bytes::from_static(br#"{"using":[],"methodCalls":[]}"#);
        let guarded = JmapBody::parse(bytes.clone());
        assert!(guarded.value().is_some());
        // What the feature guard does: rebuild the body from its buffer.
        let collected = axum::body::to_bytes(Body::from(guarded.bytes().clone()), 1 << 20)
            .await
            .unwrap();
        assert!(
            guarded.reads(&collected),
            "collecting a one-buffer body keeps the buffer"
        );
        let digest = guarded.digest();
        let reused = JmapBody::for_handler(Some(guarded), collected);
        assert_eq!(reused.digest(), digest);

        // Equal bytes in another buffer: parsed afresh, never trusted.
        let other = Bytes::copy_from_slice(&bytes);
        let guarded = JmapBody::parse(Bytes::from_static(br#"{"using":["x"]}"#));
        assert!(!guarded.reads(&other));
        let fresh = JmapBody::for_handler(Some(guarded), other.clone());
        assert_eq!(
            fresh.value(),
            serde_json::from_slice::<Value>(&other).ok().as_ref()
        );
        assert_eq!(fresh.digest(), <[u8; 32]>::from(Sha256::digest(&other)));

        // Not JSON: no value, same as the handler's own parse.
        let garbage = JmapBody::for_handler(None, Bytes::from_static(b"{not json"));
        assert!(garbage.value().is_none());
    }
}
