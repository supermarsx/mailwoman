//! Assertion Consumer Service (ACS): consume the base64 `SAMLResponse` an IdP POSTs
//! (HTTP-POST binding), verify its XML-DSig signature, and validate + extract the
//! assertion (plan §5). This ties [`super::dsig`] (signature) and
//! [`super::assertion`] (conditions/audience/replay + identity) together.
//!
//! The SAML `Response` may carry the signature on the `Response`, the `Assertion`, or
//! both. We verify the signature that covers the assertion we consume: a directly
//! signed `Assertion`, else a signed enclosing `Response`. An encrypted
//! assertion always requires an enclosing signature verified before decryption.

use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use chrono::{DateTime, Utc};

use super::assertion::{self, AssertionContext, SAML_ASSERTION_NS, SAML_PROTOCOL_NS};
use super::c14n;
use super::dsig::{self, DSIG_NS};
use super::encryption::Encryption;
use crate::{ClaimMap, SsoError, SsoIdentity};

/// Inputs the provider supplies to process an ACS POST.
pub struct AcsContext<'a> {
    /// Our SP entity ID (required assertion audience).
    pub sp_entity_id: &'a str,
    /// Our ACS URL (required `Recipient`, if asserted).
    pub acs_url: &'a str,
    /// Pinned IdP signing certificates (PEM) — the sole trust anchor.
    pub certs_pem: &'a [String],
    /// The configured "require signed assertions" flag. Not relied on: a valid
    /// signature covering the assertion (on it or on the enclosing Response) is
    /// always required.
    pub want_signed: bool,
    /// The pending AuthnRequest `ID` to match against `InResponseTo`.
    pub expected_in_response_to: Option<&'a str>,
    /// IdP attribute → account-field mapping.
    pub claim_map: &'a ClaimMap,
    /// Current time (injected for tests).
    pub now: DateTime<Utc>,
}

/// The outcome of a successful ACS: the identity plus the replay-cache keys.
#[derive(Debug, Clone)]
pub struct AcsResult {
    /// Extracted identity.
    pub identity: SsoIdentity,
    /// Consumed assertion `ID` (for the one-time replay cache).
    pub assertion_id: String,
    /// Tightest assertion expiry (replay-cache TTL).
    pub not_on_or_after: Option<DateTime<Utc>>,
}

/// Process a base64 `SAMLResponse` (HTTP-POST binding value).
pub fn process_response(saml_response_b64: &str, ctx: &AcsContext) -> Result<AcsResult, SsoError> {
    process_response_with_encryption(saml_response_b64, ctx, None)
}

pub(super) fn process_response_with_encryption(
    saml_response_b64: &str,
    ctx: &AcsContext,
    encryption: Option<&Encryption>,
) -> Result<AcsResult, SsoError> {
    const MAX_RESPONSE_B64_BYTES: usize = 512 * 1024;
    if saml_response_b64.len() > MAX_RESPONSE_B64_BYTES {
        return Err(SsoError::TokenValidation(
            "SAMLResponse exceeds the size limit".into(),
        ));
    }
    let xml_bytes = B64
        .decode(strip_ws(saml_response_b64))
        .map_err(|_| SsoError::TokenValidation("SAMLResponse not base64".into()))?;
    let xml = std::str::from_utf8(&xml_bytes)
        .map_err(|_| SsoError::TokenValidation("SAMLResponse not UTF-8".into()))?;
    // Fail closed on a provider that cannot pin anything: with no trust anchor, no
    // audience or no ACS address, the checks below could pass vacuously.
    if ctx.certs_pem.is_empty() {
        return Err(SsoError::Config(
            "no IdP signing certificate configured".into(),
        ));
    }
    if ctx.sp_entity_id.is_empty() || ctx.acs_url.is_empty() {
        return Err(SsoError::Config(
            "SP entity id and ACS URL must be configured".into(),
        ));
    }
    let root = c14n::parse_document(xml)?;
    if root.local != "Response" || root.ns_uri() != SAML_PROTOCOL_NS {
        return Err(SsoError::TokenValidation("not a samlp:Response".into()));
    }

    // Destination, when present, must be our ACS (required by the profile on a
    // signed Response; an unsigned Response's Destination is not trusted anyway).
    if let Some(dest) = root.attr("Destination")
        && dest != ctx.acs_url
    {
        return Err(SsoError::AudienceMismatch);
    }

    // Response-level InResponseTo (CSRF/replay binding to our AuthnRequest).
    if let Some(irt) = root.attr("InResponseTo") {
        match ctx.expected_in_response_to {
            Some(expected) if expected == irt => {}
            _ => return Err(SsoError::Replay),
        }
    }

    // Top-level Status must be Success.
    let status_code = root
        .child(SAML_PROTOCOL_NS, "Status")
        .and_then(|status| status.child(SAML_PROTOCOL_NS, "StatusCode"))
        .and_then(|code| code.attr("Value"));
    if status_code != Some("urn:oasis:names:tc:SAML:2.0:status:Success") {
        return Err(SsoError::TokenValidation(
            "SAML response status is not Success".into(),
        ));
    }

    let assertions = root.children_named(SAML_ASSERTION_NS, "Assertion");
    let encrypted = root.children_named(SAML_ASSERTION_NS, "EncryptedAssertion");
    let decrypted;
    let assertion = match (assertions.as_slice(), encrypted.as_slice(), encryption) {
        ([assertion], [], None) => {
            if root
                .descendant(SAML_ASSERTION_NS, "EncryptedAssertion")
                .is_some()
            {
                return Err(SsoError::TokenValidation(
                    "unexpected EncryptedAssertion".into(),
                ));
            }
            if assertion.child(DSIG_NS, "Signature").is_some() {
                dsig::verify_signed_element(assertion, ctx.certs_pem)?;
            } else {
                dsig::verify_signed_element(&root, ctx.certs_pem)?;
            }
            *assertion
        }
        ([], [encrypted], Some(encryption)) => {
            if root.children_named(DSIG_NS, "Signature").len() != 1 {
                return Err(SsoError::SignatureInvalid(
                    "encrypted assertions require exactly one Response signature".into(),
                ));
            }
            dsig::verify_signed_element(&root, ctx.certs_pem)?;
            if root.attr("Destination") != Some(ctx.acs_url) {
                return Err(SsoError::AudienceMismatch);
            }
            if ctx.expected_in_response_to.is_none()
                || root.attr("InResponseTo") != ctx.expected_in_response_to
            {
                return Err(SsoError::Replay);
            }
            let plaintext = encryption.decrypt(encrypted)?;
            let xml = std::str::from_utf8(&plaintext).map_err(|_| {
                SsoError::TokenValidation("invalid encrypted SAML assertion".into())
            })?;
            decrypted = c14n::parse_document(xml).map_err(|_| {
                SsoError::TokenValidation("invalid encrypted SAML assertion".into())
            })?;
            if decrypted.local != "Assertion" || decrypted.ns_uri() != SAML_ASSERTION_NS {
                return Err(SsoError::TokenValidation(
                    "invalid encrypted SAML assertion".into(),
                ));
            }
            if decrypted.child(DSIG_NS, "Signature").is_some() {
                dsig::verify_signed_element(&decrypted, ctx.certs_pem)?;
            }
            &decrypted
        }
        ([], [_], None) => {
            return Err(SsoError::TokenValidation(
                "EncryptedAssertion is disabled".into(),
            ));
        }
        ([_], [], Some(_)) => {
            return Err(SsoError::TokenValidation(
                "SAML assertion encryption is required".into(),
            ));
        }
        _ => {
            return Err(SsoError::TokenValidation(
                "Response must carry exactly one Assertion or EncryptedAssertion".into(),
            ));
        }
    };

    // ── Conditions / audience / InResponseTo / identity ──
    let validated = assertion::validate_and_extract(
        assertion,
        &AssertionContext {
            sp_entity_id: ctx.sp_entity_id,
            acs_url: ctx.acs_url,
            expected_in_response_to: ctx.expected_in_response_to,
            claim_map: ctx.claim_map,
            now: ctx.now,
        },
    )?;

    Ok(AcsResult {
        identity: validated.identity,
        assertion_id: validated.assertion_id,
        not_on_or_after: validated.not_on_or_after,
    })
}

fn strip_ws(s: &str) -> String {
    s.split_whitespace().collect()
}
