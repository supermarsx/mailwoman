//! SAML 2.0 SP login backend. XML parsing uses `quick-xml`, XML-DSig uses
//! RustCrypto (`rsa`/`p256`/`sha2`), assertion decryption uses AWS-LC, and
//! the HTTP-Redirect codec uses `flate2`.
//!
//! ## Bounded profile (plan §5)
//! * **SP-initiated SSO only** — no IdP-initiated unsolicited-response acceptance
//!   (a security-positive omission).
//! * Bindings: **HTTP-Redirect** for the `AuthnRequest` ([`authnrequest`]),
//!   **HTTP-POST** for the `SAMLResponse` at the ACS ([`acs`]).
//! * Signatures: **RSA-SHA256** and **ECDSA-SHA256** over **exclusive C14N**
//!   ([`c14n`]), enveloped-signature transform, SHA-256 reference digest, verified
//!   against the IdP signing cert **pinned in config** ([`dsig`]).
//! * Assertion: `Conditions` (audience = our SP entity ID, validity window with
//!   clock skew), `InResponseTo` binding, one-time replay cache, NameID + attribute
//!   extraction into an [`SsoIdentity`] via [`ClaimMap`] ([`assertion`]).
//! * `EncryptedAssertion`: optional per provider. The enclosing Response must be
//!   signed, and the ciphertext must use the XML Encryption 1.1 profile.
//!
//! Every failure is a uniform-401 [`SsoError`]; no assertion content is logged.

use std::collections::HashMap;
use std::io::Write;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use chrono::Utc;
use flate2::Compression;
use flate2::read::DeflateDecoder;
use flate2::write::DeflateEncoder;

use crate::state::{PendingState, new_state_token};
use crate::{
    BeginRedirect, Metadata, Redirect, SamlConfig, SsoBackend, SsoCallback, SsoConfig, SsoError,
    SsoIdentity, SsoLogin,
};

pub mod acs;
pub mod assertion;
pub mod authnrequest;
pub mod c14n;
pub mod dsig;
mod encryption;
pub mod metadata;

/// How long a consumed assertion `ID` is remembered for replay defence when the
/// assertion carries no `NotOnOrAfter`.
const REPLAY_FALLBACK_TTL: Duration = Duration::from_secs(600);

/// A SAML 2.0 Service-Provider backend implementing [`SsoLogin`].
#[derive(Debug, Clone)]
pub struct SamlProvider {
    backend: SsoBackend,
    encryption: Option<Arc<encryption::Encryption>>,
    /// One-time cache of consumed assertion IDs → expiry (replay defence, plan §5).
    seen: Arc<Mutex<HashMap<String, Instant>>>,
}

impl SamlProvider {
    /// Build a provider from a resolved [`SsoBackend`]. Errors if the backend is not
    /// SAML, or if it could not verify who signs in: signed assertions switched off,
    /// no pinned IdP signing certificate, or no SP entity id / ACS URL. Such a row
    /// (e.g. one saved empty by an older console) is never served.
    pub fn new(mut backend: SsoBackend) -> Result<Self, SsoError> {
        let secret = backend.secret.take().map(zeroize::Zeroizing::new);
        let cfg = Self::saml_config(&backend)?;
        if !cfg.want_assertions_signed {
            return Err(SsoError::Config(
                "SAML backend accepts unsigned assertions; refused".into(),
            ));
        }
        if cfg.idp_signing_certs_pem.is_empty() {
            return Err(SsoError::Config(
                "SAML backend has no IdP signing certificate".into(),
            ));
        }
        if cfg.sp_entity_id.is_empty() || cfg.acs_url.is_empty() {
            return Err(SsoError::Config(
                "SAML backend has no SP entity id or ACS URL".into(),
            ));
        }
        let encryption = Self::load_encryption(cfg, secret.as_ref().map(|pem| pem.as_slice()))
            .map_err(|problem| SsoError::Config(problem.message))?
            .map(Arc::new);
        Ok(SamlProvider {
            backend,
            encryption,
            seen: Arc::new(Mutex::new(HashMap::new())),
        })
    }

    /// Check the encrypted assertion settings before saving an admin edit.
    pub fn validate_encryption(
        config: &SamlConfig,
        secret: Option<&[u8]>,
    ) -> Result<(), crate::admin_wire::FieldError> {
        // The metadata field holds only public material even if encryption is off.
        if !config.want_encrypted
            && let Some(cert) = &config.sp_encryption_cert_pem
        {
            encryption::public_certificate(cert)?;
        }
        Self::load_encryption(config, secret).map(|_| ())
    }

    fn load_encryption(
        config: &SamlConfig,
        secret: Option<&[u8]>,
    ) -> Result<Option<encryption::Encryption>, crate::admin_wire::FieldError> {
        config
            .want_encrypted
            .then(|| encryption::Encryption::new(secret, config.sp_encryption_cert_pem.as_deref()))
            .transpose()
    }

    /// The resolved backend.
    pub fn backend(&self) -> &SsoBackend {
        &self.backend
    }

    fn saml_config(backend: &SsoBackend) -> Result<&SamlConfig, SsoError> {
        match &backend.config {
            SsoConfig::Saml(c) => Ok(c),
            SsoConfig::Oidc(_) => Err(SsoError::Config(
                "SamlProvider built from an OIDC backend".into(),
            )),
        }
    }

    fn config(&self) -> &SamlConfig {
        match &self.backend.config {
            SsoConfig::Saml(c) => c,
            // unreachable: `new` rejects non-SAML backends.
            SsoConfig::Oidc(_) => unreachable!("SamlProvider always holds a SAML config"),
        }
    }

    /// Record a consumed assertion `ID`; returns `Err(Replay)` if already seen.
    fn remember(&self, assertion_id: &str, expiry: Instant) -> Result<(), SsoError> {
        let mut seen = self.seen.lock().expect("replay cache poisoned");
        let now = Instant::now();
        seen.retain(|_, exp| *exp > now);
        if seen.contains_key(assertion_id) {
            return Err(SsoError::Replay);
        }
        seen.insert(assertion_id.to_string(), expiry);
        Ok(())
    }
}

/// Raw-DEFLATE compress (RFC 1951, no zlib header) for the SAML HTTP-Redirect
/// binding — the `SAMLRequest`/`SAMLResponse` are DEFLATEd then base64'd. Pure-Rust
/// `flate2` (miniz_oxide) backend.
pub fn deflate(xml: &[u8]) -> Result<Vec<u8>, SsoError> {
    let mut enc = DeflateEncoder::new(Vec::new(), Compression::fast());
    enc.write_all(xml)
        .map_err(|e| SsoError::Config(format!("deflate: {e}")))?;
    enc.finish()
        .map_err(|e| SsoError::Config(format!("deflate: {e}")))
}

/// Raw-DEFLATE decompress — the inverse of [`deflate`], for decoding an inbound
/// HTTP-Redirect `SAMLResponse` (e2's SLO/redirect path).
pub fn inflate(bytes: &[u8]) -> Result<Vec<u8>, SsoError> {
    use std::io::Read;
    let mut out = Vec::new();
    DeflateDecoder::new(bytes)
        .read_to_end(&mut out)
        .map_err(|e| SsoError::TokenValidation(format!("inflate: {e}")))?;
    Ok(out)
}

#[async_trait::async_trait]
impl SsoLogin for SamlProvider {
    async fn begin(&self, relay_state: Option<String>) -> Result<BeginRedirect, SsoError> {
        let cfg = self.config();
        if cfg.idp_sso_url.is_empty() {
            return Err(SsoError::Config("SAML idp_sso_url not configured".into()));
        }
        let request_id = format!("_{}", new_state_token());
        let state_token = new_state_token();
        let issue_instant = Utc::now().format("%Y-%m-%dT%H:%M:%SZ").to_string();

        let xml = authnrequest::build_xml(
            &request_id,
            &issue_instant,
            &cfg.sp_entity_id,
            &cfg.acs_url,
            &cfg.idp_sso_url,
            &cfg.nameid_format,
        );
        let url = authnrequest::redirect_url(&cfg.idp_sso_url, &xml, &state_token)?;

        Ok(BeginRedirect {
            url,
            state_token,
            pending: PendingState::Saml {
                request_id,
                relay_state,
            },
        })
    }

    async fn complete(&self, callback: SsoCallback) -> Result<SsoIdentity, SsoError> {
        let cfg = self.config();
        let saml_response = callback
            .param("SAMLResponse")
            .ok_or_else(|| SsoError::TokenValidation("missing SAMLResponse".into()))?;

        let expected_in_response_to = match &callback.pending {
            PendingState::Saml { request_id, .. } => Some(request_id.as_str()),
            PendingState::Oidc { .. } => {
                return Err(SsoError::Config(
                    "SAML complete got OIDC pending state".into(),
                ));
            }
        };

        let now = Utc::now();
        let result = acs::process_response_with_encryption(
            saml_response,
            &acs::AcsContext {
                sp_entity_id: &cfg.sp_entity_id,
                acs_url: &cfg.acs_url,
                certs_pem: &cfg.idp_signing_certs_pem,
                want_signed: cfg.want_assertions_signed,
                expected_in_response_to,
                claim_map: &self.backend.claim_map,
                now,
            },
            self.encryption.as_deref(),
        )?;

        // Replay defence: an assertion ID is consumable at most once.
        let ttl = result
            .not_on_or_after
            .and_then(|exp| (exp - now).to_std().ok())
            .unwrap_or(REPLAY_FALLBACK_TTL);
        self.remember(&result.assertion_id, Instant::now() + ttl)?;

        Ok(result.identity)
    }

    fn metadata(&self) -> Option<Metadata> {
        let cfg = self.config();
        Some(Metadata {
            content_type: "application/samlmetadata+xml".to_string(),
            body: metadata::sp_metadata_with_encryption(
                &cfg.sp_entity_id,
                &cfg.acs_url,
                &cfg.nameid_format,
                cfg.idp_slo_url.as_deref(),
                self.encryption
                    .as_ref()
                    .and_then(|encryption| encryption.certificate_b64.as_deref()),
            ),
        })
    }

    fn logout(&self, subject: &str) -> Option<Redirect> {
        let cfg = self.config();
        let slo_url = cfg.idp_slo_url.as_deref()?;
        let request_id = format!("_{}", new_state_token());
        let issue_instant = Utc::now().format("%Y-%m-%dT%H:%M:%SZ").to_string();
        let xml = build_logout_request(
            &request_id,
            &issue_instant,
            &cfg.sp_entity_id,
            slo_url,
            subject,
        );
        let state_token = new_state_token();
        authnrequest::redirect_url(slo_url, &xml, &state_token)
            .ok()
            .map(|url| Redirect { url })
    }
}

fn build_logout_request(
    request_id: &str,
    issue_instant: &str,
    sp_entity_id: &str,
    destination: &str,
    name_id: &str,
) -> String {
    let esc_attr = |s: &str| {
        s.replace('&', "&amp;")
            .replace('<', "&lt;")
            .replace('"', "&quot;")
    };
    let esc_text = |s: &str| {
        s.replace('&', "&amp;")
            .replace('<', "&lt;")
            .replace('>', "&gt;")
    };
    format!(
        "<samlp:LogoutRequest xmlns:samlp=\"urn:oasis:names:tc:SAML:2.0:protocol\" \
         xmlns:saml=\"urn:oasis:names:tc:SAML:2.0:assertion\" ID=\"{id}\" Version=\"2.0\" \
         IssueInstant=\"{instant}\" Destination=\"{dest}\">\
         <saml:Issuer>{issuer}</saml:Issuer><saml:NameID>{nameid}</saml:NameID>\
         </samlp:LogoutRequest>",
        id = esc_attr(request_id),
        instant = esc_attr(issue_instant),
        dest = esc_attr(destination),
        issuer = esc_text(sp_entity_id),
        nameid = esc_text(name_id),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{ClaimMap, SsoKind, SsoScope};

    fn saml_backend() -> SsoBackend {
        SsoBackend {
            id: "corp-saml".into(),
            kind: SsoKind::Saml,
            display_name: "Acme SAML".into(),
            scope: SsoScope::Domain("acme.test".into()),
            enabled: true,
            config: SsoConfig::Saml(SamlConfig {
                sp_entity_id: "https://mail.example/sp".into(),
                acs_url: "https://mail.example/acs".into(),
                idp_sso_url: "https://idp.example/sso".into(),
                idp_signing_certs_pem: vec!["PEM".into()],
                want_assertions_signed: true,
                ..Default::default()
            }),
            claim_map: ClaimMap::default(),
            secret: None,
        }
    }

    #[test]
    fn refuses_a_backend_that_cannot_verify_who_signs_in() {
        let edit = |f: fn(&mut SamlConfig)| {
            let mut b = saml_backend();
            if let SsoConfig::Saml(c) = &mut b.config {
                f(c);
            }
            SamlProvider::new(b)
        };
        assert!(matches!(
            edit(|c| c.want_assertions_signed = false),
            Err(SsoError::Config(_))
        ));
        assert!(matches!(
            edit(|c| c.idp_signing_certs_pem.clear()),
            Err(SsoError::Config(_))
        ));
        assert!(matches!(
            edit(|c| c.sp_entity_id.clear()),
            Err(SsoError::Config(_))
        ));
        assert!(matches!(
            edit(|c| c.acs_url.clear()),
            Err(SsoError::Config(_))
        ));
        // A stored row without the key reads as signed (storage default).
        let stored: SamlConfig = serde_json::from_str(
            r#"{"sp_entity_id":"https://m/sp","acs_url":"https://m/acs","idp_sso_url":"https://i/sso","idp_signing_certs_pem":["PEM"]}"#,
        )
        .unwrap();
        assert!(edit_from(stored).is_ok());
    }

    fn edit_from(c: SamlConfig) -> Result<SamlProvider, SsoError> {
        let mut b = saml_backend();
        b.config = SsoConfig::Saml(c);
        SamlProvider::new(b)
    }

    #[test]
    fn builds_from_valid_saml_backend() {
        let p = SamlProvider::new(saml_backend()).unwrap();
        assert_eq!(p.backend().id, "corp-saml");
    }

    #[test]
    fn rejects_oidc_backend() {
        let mut b = saml_backend();
        b.config = SsoConfig::Oidc(Default::default());
        assert!(matches!(SamlProvider::new(b), Err(SsoError::Config(_))));
    }

    #[test]
    fn deflate_inflate_round_trips() {
        let xml = b"<samlp:AuthnRequest xmlns:samlp=\"urn:oasis:names:tc:SAML:2.0:protocol\"/>";
        let compressed = deflate(xml).unwrap();
        assert_eq!(inflate(&compressed).unwrap(), xml);
        assert_ne!(compressed, xml, "should actually compress/transform");
    }

    #[tokio::test]
    async fn begin_produces_redirect_with_saml_request() {
        let p = SamlProvider::new(saml_backend()).unwrap();
        let begin = p.begin(Some("/inbox".into())).await.unwrap();
        assert!(
            begin
                .url
                .starts_with("https://idp.example/sso?SAMLRequest=")
        );
        assert!(begin.url.contains("RelayState="));
        match &begin.pending {
            PendingState::Saml {
                request_id,
                relay_state,
            } => {
                assert!(request_id.starts_with('_'));
                assert_eq!(relay_state.as_deref(), Some("/inbox"));
            }
            _ => panic!("expected SAML pending state"),
        }
    }

    #[test]
    fn metadata_and_logout_are_populated() {
        let mut b = saml_backend();
        if let SsoConfig::Saml(c) = &mut b.config {
            c.idp_slo_url = Some("https://idp.example/slo".into());
            c.nameid_format = "urn:oasis:names:tc:SAML:2.0:nameid-format:persistent".into();
        }
        let p = SamlProvider::new(b).unwrap();
        let md = p.metadata().unwrap();
        assert_eq!(md.content_type, "application/samlmetadata+xml");
        assert!(md.body.contains("entityID=\"https://mail.example/sp\""));
        let lo = p.logout("user@acme.test").unwrap();
        assert!(lo.url.starts_with("https://idp.example/slo?SAMLRequest="));
    }
}
