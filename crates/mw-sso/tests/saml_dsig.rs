//! SAML XML-DSig acceptance (t9-e2). Proves the hand-rolled exc-C14N + XML-DSig
//! validator end-to-end with **real cryptography**: assertions are signed with the
//! RustCrypto signing keys (RSA-SHA256 over the exclusive-C14N form) and verified
//! against a **real OpenSSL-generated X.509 certificate** (the `alice` RSA-2048 cert
//! recorded for the mw-crypto interop suite), plus an ECDSA-SHA256 path.
//!
//! Coverage: a valid signature verifies (positive); and each defence rejects —
//! unsigned, tampered digest, tampered SignatureValue, wrong audience, expired,
//! and replayed / wrong `InResponseTo`.
//!
//! NB: the validator both-signs-and-verifies here, so this proves the pipeline is
//! internally exact and the crypto/cert path is real. Byte-exact interop against a
//! foreign IdP's own canonicalizer (a live Keycloak) is the remaining step, deferred
//! to the e6 live-Keycloak gate — see .orchestration/logs/t9-e2.md.

use std::collections::BTreeSet;

use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use chrono::{Duration, Utc};
use mw_sso::saml::acs::{self, AcsContext};
use mw_sso::saml::c14n;
use mw_sso::{ClaimMap, SsoError};

const DS: &str = "http://www.w3.org/2000/09/xmldsig#";
const EXC: &str = "http://www.w3.org/2001/10/xml-exc-c14n#";
const ENV: &str = "http://www.w3.org/2000/09/xmldsig#enveloped-signature";
const SHA256D: &str = "http://www.w3.org/2001/04/xmlenc#sha256";
const RSA256: &str = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256";
const ECDSA256: &str = "http://www.w3.org/2001/04/xmldsig-more#ecdsa-sha256";

const SP_ENTITY_ID: &str = "https://mail.example/sp";
const ACS_URL: &str = "https://mail.example/acs";
const NAME_ID: &str = "user@acme.test";

fn fixture(rel: &str) -> String {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("tests/fixtures/saml")
        .join(rel);
    std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("fixture {rel}: {e}"))
}

fn idp_cert_pem() -> String {
    fixture("idp-signing.crt.pem")
}

// ── Signing helpers (a stand-in IdP) ─────────────────────────────────────────

fn digest_of(xml: &str, id: &str) -> String {
    let root = c14n::parse_document(xml).expect("parse for digest");
    let el = root.find_by_id(id).expect("element by id");
    let canon = c14n::canonicalize(el, &BTreeSet::new(), None);
    B64.encode(sha256(canon.as_bytes()))
}

fn sha256(data: &[u8]) -> Vec<u8> {
    use sha2::{Digest, Sha256};
    Sha256::digest(data).to_vec()
}

fn signed_info_xml(ref_id: &str, digest: &str, sig_alg: &str) -> String {
    format!(
        "<ds:SignedInfo xmlns:ds=\"{DS}\">\
         <ds:CanonicalizationMethod Algorithm=\"{EXC}\"/>\
         <ds:SignatureMethod Algorithm=\"{sig_alg}\"/>\
         <ds:Reference URI=\"#{ref_id}\">\
         <ds:Transforms><ds:Transform Algorithm=\"{ENV}\"/><ds:Transform Algorithm=\"{EXC}\"/></ds:Transforms>\
         <ds:DigestMethod Algorithm=\"{SHA256D}\"/><ds:DigestValue>{digest}</ds:DigestValue>\
         </ds:Reference></ds:SignedInfo>"
    )
}

fn canon_signed_info(si_xml: &str) -> Vec<u8> {
    // Canonicalize SignedInfo exactly as the verifier does (apex, empty rendered set).
    let root = c14n::parse_document(si_xml).expect("parse SignedInfo");
    c14n::canonicalize(&root, &BTreeSet::new(), None).into_bytes()
}

fn rsa_sign(message: &[u8]) -> String {
    use rsa::RsaPrivateKey;
    use rsa::pkcs1v15;
    use rsa::pkcs8::DecodePrivateKey;
    use sha2::Sha256;
    use signature::{SignatureEncoding, Signer};

    let key = RsaPrivateKey::from_pkcs8_pem(&fixture("idp-signing.key.pem")).expect("rsa key");
    let sk = pkcs1v15::SigningKey::<Sha256>::new(key);
    let sig = sk.sign(message);
    B64.encode(sig.to_bytes())
}

fn signature_block(si_xml: &str, sig_value: &str) -> String {
    format!(
        "<ds:Signature xmlns:ds=\"{DS}\">{si_xml}<ds:SignatureValue>{sig_value}</ds:SignatureValue>\
         <ds:KeyInfo><ds:X509Data><ds:X509Certificate>ignored</ds:X509Certificate></ds:X509Data></ds:KeyInfo>\
         </ds:Signature>"
    )
}

// ── Response builder ─────────────────────────────────────────────────────────

struct Params {
    audience: String,
    in_response_to: String,
    not_before_offset_min: i64,
    not_on_or_after_offset_min: i64,
    assertion_id: String,
    sign: bool,
    tamper_digest: bool,
    tamper_sig: bool,
    sig_alg: &'static str,
}

impl Default for Params {
    fn default() -> Self {
        Params {
            audience: SP_ENTITY_ID.into(),
            in_response_to: "_req-abc".into(),
            not_before_offset_min: -5,
            not_on_or_after_offset_min: 5,
            assertion_id: "_assert-1".into(),
            sign: true,
            tamper_digest: false,
            tamper_sig: false,
            sig_alg: RSA256,
        }
    }
}

fn assertion_body(p: &Params) -> String {
    let now = Utc::now();
    let iso = |d: Duration| (now + d).format("%Y-%m-%dT%H:%M:%SZ").to_string();
    let nb = iso(Duration::minutes(p.not_before_offset_min));
    let noa = iso(Duration::minutes(p.not_on_or_after_offset_min));
    format!(
        "<saml:Assertion xmlns:saml=\"urn:oasis:names:tc:SAML:2.0:assertion\" \
         ID=\"{aid}\" Version=\"2.0\" IssueInstant=\"{ii}\">\
         <saml:Issuer>https://idp.example/entity</saml:Issuer>\
         <saml:Subject>\
         <saml:NameID Format=\"urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress\">{nameid}</saml:NameID>\
         <saml:SubjectConfirmation Method=\"urn:oasis:names:tc:SAML:2.0:cm:bearer\">\
         <saml:SubjectConfirmationData InResponseTo=\"{irt}\" Recipient=\"{acs}\" NotOnOrAfter=\"{noa}\"/>\
         </saml:SubjectConfirmation></saml:Subject>\
         <saml:Conditions NotBefore=\"{nb}\" NotOnOrAfter=\"{noa}\">\
         <saml:AudienceRestriction><saml:Audience>{aud}</saml:Audience></saml:AudienceRestriction>\
         </saml:Conditions>\
         <saml:AttributeStatement>\
         <saml:Attribute Name=\"email\"><saml:AttributeValue>{nameid}</saml:AttributeValue></saml:Attribute>\
         <saml:Attribute Name=\"displayName\"><saml:AttributeValue>Test User</saml:AttributeValue></saml:Attribute>\
         <saml:Attribute Name=\"groups\"><saml:AttributeValue>staff</saml:AttributeValue>\
         <saml:AttributeValue>eng</saml:AttributeValue></saml:Attribute>\
         </saml:AttributeStatement></saml:Assertion>",
        aid = p.assertion_id,
        ii = iso(Duration::zero()),
        nameid = NAME_ID,
        irt = p.in_response_to,
        acs = ACS_URL,
        noa = noa,
        nb = nb,
        aud = p.audience,
    )
}

/// Build a base64 `SAMLResponse` per `p`, signing the assertion when requested.
fn build_response(p: &Params) -> String {
    let bare = assertion_body(p);
    let assertion = if p.sign {
        let mut digest = digest_of(&bare, &p.assertion_id);
        if p.tamper_digest {
            digest = flip_b64(&digest);
        }
        let si = signed_info_xml(&p.assertion_id, &digest, p.sig_alg);
        let mut sig_value = match p.sig_alg {
            RSA256 => rsa_sign(&canon_signed_info(&si)),
            ECDSA256 => ecdsa_sign(&canon_signed_info(&si)),
            _ => unreachable!(),
        };
        if p.tamper_sig {
            sig_value = flip_b64(&sig_value);
        }
        let sig = signature_block(&si, &sig_value);
        // Enveloped: insert the Signature immediately after the Issuer element.
        bare.replacen("</saml:Issuer>", &format!("</saml:Issuer>{sig}"), 1)
    } else {
        bare
    };

    let now = Utc::now();
    let resp = format!(
        "<samlp:Response xmlns:samlp=\"urn:oasis:names:tc:SAML:2.0:protocol\" \
         ID=\"_resp-1\" Version=\"2.0\" IssueInstant=\"{ii}\" InResponseTo=\"{irt}\" \
         Destination=\"{acs}\">\
         <samlp:Status><samlp:StatusCode Value=\"urn:oasis:names:tc:SAML:2.0:status:Success\"/></samlp:Status>\
         {assertion}</samlp:Response>",
        ii = now.format("%Y-%m-%dT%H:%M:%SZ"),
        irt = p.in_response_to,
        acs = ACS_URL,
    );
    B64.encode(resp)
}

fn ecdsa_sign(message: &[u8]) -> String {
    use p256::ecdsa::SigningKey;
    use p256::ecdsa::signature::Signer;
    // A fixed valid P-256 scalar; deterministic (RFC 6979) signing needs no RNG.
    let sk = SigningKey::from_slice(&[0x11u8; 32]).expect("p256 key");
    let sig: p256::ecdsa::Signature = sk.sign(message);
    B64.encode(sig.to_bytes()) // raw r‖s (64 bytes), the XML-DSig ECDSA form
}

fn ecdsa_public_key_pem() -> String {
    use p256::ecdsa::SigningKey;
    use p256::pkcs8::EncodePublicKey;
    use p256::pkcs8::LineEnding;
    let sk = SigningKey::from_slice(&[0x11u8; 32]).unwrap();
    sk.verifying_key()
        .to_public_key_pem(LineEnding::LF)
        .unwrap()
}

fn flip_b64(s: &str) -> String {
    // Corrupt one byte of the decoded value and re-encode (keeps it valid base64).
    let mut bytes = B64.decode(s).expect("b64");
    if let Some(b) = bytes.last_mut() {
        *b ^= 0xff;
    }
    B64.encode(bytes)
}

// ── Test harness ─────────────────────────────────────────────────────────────

fn ctx<'a>(certs: &'a [String], want_signed: bool, irt: Option<&'a str>) -> AcsContext<'a> {
    AcsContext {
        sp_entity_id: SP_ENTITY_ID,
        acs_url: ACS_URL,
        certs_pem: certs,
        want_signed,
        expected_in_response_to: irt,
        claim_map: CLAIM_MAP.get_or_init(ClaimMap::default),
        now: Utc::now(),
    }
}

static CLAIM_MAP: std::sync::OnceLock<ClaimMap> = std::sync::OnceLock::new();

fn run(p: &Params, certs: &[String], irt: Option<&str>) -> Result<mw_sso::SsoIdentity, SsoError> {
    let resp = build_response(p);
    acs::process_response(&resp, &ctx(certs, true, irt)).map(|r| r.identity)
}

// ── Positive ─────────────────────────────────────────────────────────────────

#[test]
fn valid_rsa_signed_response_verifies_against_real_cert() {
    let certs = vec![idp_cert_pem()];
    let id = run(&Params::default(), &certs, Some("_req-abc")).expect("valid response");
    assert_eq!(id.subject, NAME_ID);
    assert_eq!(id.email.as_deref(), Some(NAME_ID));
    assert_eq!(id.display_name.as_deref(), Some("Test User"));
    assert_eq!(id.groups, vec!["staff".to_string(), "eng".to_string()]);
}

#[test]
fn valid_ecdsa_signed_response_verifies() {
    let certs = vec![ecdsa_public_key_pem()];
    let p = Params {
        sig_alg: ECDSA256,
        ..Default::default()
    };
    let id = run(&p, &certs, Some("_req-abc")).expect("valid ecdsa response");
    assert_eq!(id.subject, NAME_ID);
}

// ── Negative ─────────────────────────────────────────────────────────────────

#[test]
fn unsigned_response_is_rejected_when_signature_required() {
    let certs = vec![idp_cert_pem()];
    let p = Params {
        sign: false,
        ..Default::default()
    };
    assert!(matches!(
        run(&p, &certs, Some("_req-abc")),
        Err(SsoError::SignatureInvalid(_))
    ));
}

#[test]
fn tampered_digest_is_rejected() {
    let certs = vec![idp_cert_pem()];
    let p = Params {
        tamper_digest: true,
        ..Default::default()
    };
    // A changed DigestValue breaks the SignedInfo signature (RSA) first.
    assert!(matches!(
        run(&p, &certs, Some("_req-abc")),
        Err(SsoError::SignatureInvalid(_))
    ));
}

#[test]
fn tampered_signature_value_is_rejected() {
    let certs = vec![idp_cert_pem()];
    let p = Params {
        tamper_sig: true,
        ..Default::default()
    };
    assert!(matches!(
        run(&p, &certs, Some("_req-abc")),
        Err(SsoError::SignatureInvalid(_))
    ));
}

#[test]
fn tampered_assertion_body_breaks_reference_digest() {
    // Sign a valid assertion, then mutate a signed attribute value in the response.
    let certs = vec![idp_cert_pem()];
    let resp_b64 = build_response(&Params::default());
    let mut xml = String::from_utf8(B64.decode(&resp_b64).unwrap()).unwrap();
    xml = xml.replace("Test User", "Attacker");
    let tampered = B64.encode(xml);
    let err = acs::process_response(&tampered, &ctx(&certs, true, Some("_req-abc"))).unwrap_err();
    assert!(matches!(err, SsoError::SignatureInvalid(_)));
}

#[test]
fn wrong_audience_is_rejected() {
    let certs = vec![idp_cert_pem()];
    let p = Params {
        audience: "https://evil.example/sp".into(),
        ..Default::default()
    };
    // Re-signed with the wrong audience baked in, so the signature is valid but the
    // AudienceRestriction fails.
    assert!(matches!(
        run(&p, &certs, Some("_req-abc")),
        Err(SsoError::AudienceMismatch)
    ));
}

#[test]
fn expired_assertion_is_rejected() {
    let certs = vec![idp_cert_pem()];
    let p = Params {
        not_before_offset_min: -60,
        not_on_or_after_offset_min: -30, // window closed 30 min ago
        ..Default::default()
    };
    assert!(matches!(
        run(&p, &certs, Some("_req-abc")),
        Err(SsoError::Expired)
    ));
}

#[test]
fn wrong_in_response_to_is_replay() {
    let certs = vec![idp_cert_pem()];
    // Server expected a different pending request id than the one the assertion echoes.
    assert!(matches!(
        run(&Params::default(), &certs, Some("_different-req")),
        Err(SsoError::Replay)
    ));
}

#[test]
fn no_pinned_certificate_fails_closed() {
    let certs: Vec<String> = vec![];
    let err = run(&Params::default(), &certs, Some("_req-abc")).unwrap_err();
    // Uniform-401 family; config error (no trust anchor) rather than a silent pass.
    assert_eq!(err.login_status(), 401);
    assert!(matches!(
        err,
        SsoError::Config(_) | SsoError::SignatureInvalid(_)
    ));
}

#[test]
fn every_rejection_is_uniform_401() {
    let certs = vec![idp_cert_pem()];
    for p in [
        Params {
            tamper_sig: true,
            ..Default::default()
        },
        Params {
            audience: "x".into(),
            ..Default::default()
        },
        Params {
            not_on_or_after_offset_min: -30,
            ..Default::default()
        },
    ] {
        if let Err(e) = run(&p, &certs, Some("_req-abc")) {
            assert_eq!(e.login_status(), 401);
        } else {
            panic!("expected rejection");
        }
    }
}

// ── Signature always required; no wrapping; no vacuous checks (t46-e1) ──────────

/// Sign `assertion_xml` (enveloped, after its Issuer) with the fixture RSA key.
fn signed_assertion(p: &Params) -> String {
    String::from_utf8(B64.decode(build_response(p)).unwrap())
        .unwrap()
        .split_once("<saml:Assertion")
        .map(|(_, rest)| {
            format!(
                "<saml:Assertion{}",
                rest.trim_end_matches("</samlp:Response>")
            )
        })
        .unwrap()
}

/// A Response (ID `_resp-1`) around `inner`, unsigned.
fn response_xml(inner: &str) -> String {
    format!(
        "<samlp:Response xmlns:samlp=\"urn:oasis:names:tc:SAML:2.0:protocol\" \
         ID=\"_resp-1\" Version=\"2.0\" IssueInstant=\"{ii}\" InResponseTo=\"_req-abc\" \
         Destination=\"{ACS_URL}\">\
         <samlp:Status><samlp:StatusCode Value=\"urn:oasis:names:tc:SAML:2.0:status:Success\"/></samlp:Status>\
         {inner}</samlp:Response>",
        ii = Utc::now().format("%Y-%m-%dT%H:%M:%SZ"),
    )
}

/// Sign the whole Response (enveloped signature as its first child).
fn sign_response(xml: &str) -> String {
    let digest = digest_of(xml, "_resp-1");
    let si = signed_info_xml("_resp-1", &digest, RSA256);
    let sig = signature_block(&si, &rsa_sign(&canon_signed_info(&si)));
    let at = xml.find('>').unwrap() + 1;
    format!("{}{sig}{}", &xml[..at], &xml[at..])
}

fn unsigned_assertion(id: &str) -> String {
    assertion_body(&Params {
        assertion_id: id.into(),
        ..Default::default()
    })
}

fn process(
    xml: &str,
    certs: &[String],
    want_signed: bool,
) -> Result<mw_sso::SsoIdentity, SsoError> {
    acs::process_response(&B64.encode(xml), &ctx(certs, want_signed, Some("_req-abc")))
        .map(|r| r.identity)
}

#[test]
fn unsigned_response_is_rejected_even_when_signing_is_not_required() {
    let certs = vec![idp_cert_pem()];
    let p = Params {
        sign: false,
        ..Default::default()
    };
    let resp = build_response(&p);
    assert!(matches!(
        acs::process_response(&resp, &ctx(&certs, false, Some("_req-abc"))),
        Err(SsoError::SignatureInvalid(_))
    ));
}

#[test]
fn signed_response_around_an_unsigned_assertion_is_accepted() {
    let certs = vec![idp_cert_pem()];
    let xml = sign_response(&response_xml(&unsigned_assertion("_assert-1")));
    let id = process(&xml, &certs, true).expect("response signature covers the assertion");
    assert_eq!(id.subject, NAME_ID);
}

#[test]
fn a_second_assertion_beside_a_signed_one_is_rejected() {
    let certs = vec![idp_cert_pem()];
    let good = signed_assertion(&Params::default());
    let evil = unsigned_assertion("_evil").replace(NAME_ID, "admin@acme.test");
    for inner in [format!("{evil}{good}"), format!("{good}{evil}")] {
        let err = process(&response_xml(&inner), &certs, true).unwrap_err();
        assert!(
            matches!(
                err,
                SsoError::TokenValidation(_) | SsoError::SignatureInvalid(_)
            ),
            "{err:?}"
        );
    }
    // Also inside a signed Response: an ambiguous document is refused.
    let two = format!("{}{}", unsigned_assertion("_a1"), unsigned_assertion("_a2"));
    let err = process(&sign_response(&response_xml(&two)), &certs, true).unwrap_err();
    assert!(matches!(err, SsoError::TokenValidation(_)), "{err:?}");
}

#[test]
fn a_provider_with_nothing_pinned_fails_closed() {
    let certs = vec![idp_cert_pem()];
    let resp = build_response(&Params::default());
    // No certificates, even with signing "not required" and an unsigned response.
    let unsigned = build_response(&Params {
        sign: false,
        ..Default::default()
    });
    assert!(matches!(
        acs::process_response(&unsigned, &ctx(&[], false, Some("_req-abc"))),
        Err(SsoError::Config(_))
    ));
    // Empty audience (SP entity id) or ACS URL: refused before any check runs.
    for (sp, acs_url) in [("", ACS_URL), (SP_ENTITY_ID, "")] {
        let c = AcsContext {
            sp_entity_id: sp,
            acs_url,
            ..ctx(&certs, true, Some("_req-abc"))
        };
        assert!(matches!(
            acs::process_response(&resp, &c),
            Err(SsoError::Config(_))
        ));
    }
}

// ── Profile-required assertion parts (t46-e1): checked only if present before ──

/// The fixture assertion with the `SubjectConfirmationData` element rewritten by `f`.
fn with_scd(f: impl Fn(&str) -> String) -> String {
    let a = unsigned_assertion("_assert-1");
    let start = a.find("<saml:SubjectConfirmationData").unwrap();
    let end = start + a[start..].find("/>").unwrap() + 2;
    format!("{}{}{}", &a[..start], f(&a[start..end]), &a[end..])
}

fn drop_attr(el: &str, name: &str) -> String {
    let at = el.find(&format!(" {name}=\"")).unwrap();
    let close = at + name.len() + 3 + el[at + name.len() + 3..].find('"').unwrap() + 1;
    format!("{}{}", &el[..at], &el[close..])
}

fn signed_process(assertion: &str) -> Result<mw_sso::SsoIdentity, SsoError> {
    let certs = vec![idp_cert_pem()];
    process(&sign_response(&response_xml(assertion)), &certs, true)
}

fn encrypted_provider(
    encryption_required: bool,
    secret: Option<Vec<u8>>,
    cert: Option<String>,
) -> Result<mw_sso::SamlProvider, SsoError> {
    use mw_sso::{SamlConfig, SsoBackend, SsoConfig, SsoKind, SsoScope};

    mw_sso::SamlProvider::new(SsoBackend {
        id: "fixture-saml".into(),
        kind: SsoKind::Saml,
        display_name: "Test SAML".into(),
        scope: SsoScope::Deployment,
        enabled: true,
        config: SsoConfig::Saml(SamlConfig {
            sp_entity_id: SP_ENTITY_ID.into(),
            acs_url: ACS_URL.into(),
            idp_sso_url: "https://idp.example/sso".into(),
            idp_signing_certs_pem: vec![idp_cert_pem()],
            want_encrypted: encryption_required,
            sp_encryption_cert_pem: cert,
            ..Default::default()
        }),
        claim_map: ClaimMap::default(),
        secret,
    })
}

fn fixture_sp_key() -> String {
    use rsa::{
        RsaPrivateKey,
        pkcs1::DecodeRsaPrivateKey,
        pkcs8::{EncodePrivateKey, LineEnding},
    };
    RsaPrivateKey::from_pkcs1_pem(include_str!("fixtures/test_rsa_2048.pem"))
        .unwrap()
        .to_pkcs8_pem(LineEnding::LF)
        .unwrap()
        .to_string()
}

fn encrypted_assertion(assertion: &str, aes256: bool, bad_tag: bool) -> String {
    use aws_lc_rs::{
        aead::{AES_128_GCM, AES_256_GCM, Aad, LessSafeKey, Nonce, UnboundKey},
        rand::{SecureRandom, SystemRandom},
        rsa::{OAEP_SHA256_MGF1SHA256, OaepPublicEncryptingKey, PrivateDecryptingKey},
    };
    use rsa::{
        RsaPrivateKey,
        pkcs8::{DecodePrivateKey, EncodePrivateKey},
    };

    // Fixture-only key distinct from the IdP signing key.
    let private = RsaPrivateKey::from_pkcs8_pem(&fixture_sp_key())
        .unwrap()
        .to_pkcs8_der()
        .unwrap();
    let private = PrivateDecryptingKey::from_pkcs8(private.as_bytes()).unwrap();
    let public = OaepPublicEncryptingKey::new(private.public_key()).unwrap();
    let (cipher, algorithm) = if aes256 {
        ("aes256-gcm", &AES_256_GCM)
    } else {
        ("aes128-gcm", &AES_128_GCM)
    };
    let mut secret = vec![0; algorithm.key_len()];
    let mut iv = [0; 12];
    let random = SystemRandom::new();
    random.fill(&mut secret).unwrap();
    random.fill(&mut iv).unwrap();
    let mut wrapped = vec![0; public.ciphertext_size()];
    let wrapped = B64.encode(
        public
            .encrypt(&OAEP_SHA256_MGF1SHA256, &secret, &mut wrapped, None)
            .unwrap(),
    );
    let key = LessSafeKey::new(UnboundKey::new(algorithm, &secret).unwrap());
    let mut ciphertext = assertion.as_bytes().to_vec();
    key.seal_in_place_append_tag(
        Nonce::assume_unique_for_key(iv),
        Aad::empty(),
        &mut ciphertext,
    )
    .unwrap();
    if bad_tag {
        *ciphertext.last_mut().unwrap() ^= 1;
    }
    let value = B64.encode([iv.as_slice(), &ciphertext].concat());
    format!(
        "<saml:EncryptedAssertion xmlns:saml=\"urn:oasis:names:tc:SAML:2.0:assertion\" \
         xmlns:xenc=\"http://www.w3.org/2001/04/xmlenc#\" xmlns:ds=\"{DS}\" \
         xmlns:xenc11=\"http://www.w3.org/2009/xmlenc11#\">\
         <xenc:EncryptedData Type=\"http://www.w3.org/2001/04/xmlenc#Element\">\
         <xenc:EncryptionMethod Algorithm=\"http://www.w3.org/2009/xmlenc11#{cipher}\"/>\
         <ds:KeyInfo><xenc:EncryptedKey>\
         <xenc:EncryptionMethod Algorithm=\"http://www.w3.org/2009/xmlenc11#rsa-oaep\">\
         <ds:DigestMethod Algorithm=\"{SHA256D}\"/>\
         <xenc11:MGF Algorithm=\"http://www.w3.org/2009/xmlenc11#mgf1sha256\"/>\
         </xenc:EncryptionMethod>\
         <xenc:CipherData><xenc:CipherValue>{wrapped}</xenc:CipherValue></xenc:CipherData>\
         </xenc:EncryptedKey></ds:KeyInfo>\
         <xenc:CipherData><xenc:CipherValue>{value}</xenc:CipherValue></xenc:CipherData>\
         </xenc:EncryptedData></saml:EncryptedAssertion>"
    )
}

async fn encrypted_callback(
    provider: &mw_sso::SamlProvider,
    xml: &str,
) -> Result<mw_sso::SsoIdentity, SsoError> {
    use mw_sso::{SsoCallback, SsoLogin, state::PendingState};
    provider
        .complete(SsoCallback {
            params: [("SAMLResponse".into(), B64.encode(xml))].into(),
            pending: PendingState::Saml {
                request_id: "_req-abc".into(),
                relay_state: None,
            },
        })
        .await
}

#[tokio::test]
async fn signed_encrypted_response_validates_and_replays_only_once() {
    let provider = encrypted_provider(true, Some(fixture_sp_key().into_bytes()), None).unwrap();
    for (assertion_id, aes256) in [("_encrypted_128", false), ("_encrypted_256", true)] {
        let payload = encrypted_assertion(&unsigned_assertion(assertion_id), aes256, false);
        let xml = sign_response(&response_xml(&payload));
        let id = encrypted_callback(&provider, &xml).await.unwrap();
        assert_eq!(id.subject, NAME_ID);
        assert_eq!(id.email.as_deref(), Some(NAME_ID));
        assert!(matches!(
            encrypted_callback(&provider, &xml).await,
            Err(SsoError::Replay)
        ));
    }
}

#[tokio::test]
async fn encrypted_profile_rejects_unsigned_tampered_and_downgraded_responses() {
    let provider = encrypted_provider(true, Some(fixture_sp_key().into_bytes()), None).unwrap();
    let assertion = unsigned_assertion("_encrypted_bad");
    let encrypted = encrypted_assertion(&assertion, true, false);
    let unsigned = response_xml(&encrypted);
    let signed = sign_response(&unsigned);
    let tampered = signed.replacen("#aes256-gcm", "#aes128-gcm", 1);
    for invalid_signature in [&unsigned, &tampered] {
        assert!(matches!(
            encrypted_callback(&provider, invalid_signature).await,
            Err(SsoError::SignatureInvalid(_))
        ));
    }
    let wrong_audience = encrypted_assertion(
        &assertion.replace(SP_ENTITY_ID, "https://another.example/sp"),
        true,
        false,
    );
    assert!(matches!(
        encrypted_callback(&provider, &sign_response(&response_xml(&wrong_audience))).await,
        Err(SsoError::AudienceMismatch)
    ));
    for invalid_content in [
        encrypted_assertion(&assertion, true, true),
        encrypted.replace("mgf1sha256", "mgf1sha1"),
        format!("{assertion}{encrypted}"),
        assertion,
    ] {
        assert!(matches!(
            encrypted_callback(&provider, &sign_response(&response_xml(&invalid_content))).await,
            Err(SsoError::TokenValidation(_))
        ));
    }
    let disabled = encrypted_provider(false, None, None).unwrap();
    assert!(matches!(
        encrypted_callback(&disabled, &signed).await,
        Err(SsoError::TokenValidation(_))
    ));
}

#[test]
fn encryption_metadata_publishes_only_a_matching_public_certificate() {
    use mw_sso::SsoLogin;

    let cert = idp_cert_pem();
    assert!(encrypted_provider(true, None, Some(cert.clone())).is_err());
    assert!(
        encrypted_provider(
            true,
            Some(fixture_sp_key().into_bytes()),
            Some(cert.clone()),
        )
        .is_err()
    );
    let provider = encrypted_provider(
        true,
        Some(fixture("idp-signing.key.pem").into_bytes()),
        Some(cert),
    )
    .unwrap();
    let metadata = provider.metadata().unwrap().body;
    assert!(metadata.contains("<md:KeyDescriptor use=\"encryption\">"));
    assert!(metadata.contains("<ds:X509Certificate>"));
    assert!(metadata.contains("#aes256-gcm"));
    assert!(metadata.contains("#mgf1sha256"));
    assert!(!metadata.contains("PRIVATE KEY"));
    assert!(c14n::parse_document(&metadata).is_ok());
    let problem = mw_sso::SamlProvider::validate_encryption(
        &mw_sso::SamlConfig {
            sp_encryption_cert_pem: Some(fixture_sp_key()),
            ..Default::default()
        },
        None,
    )
    .unwrap_err();
    assert_eq!(problem.field, "config.spEncryptionCertPem");
}

#[test]
fn the_profile_required_parts_are_required() {
    // Baseline: the complete assertion, signed via the Response, is accepted.
    assert!(signed_process(&unsigned_assertion("_assert-1")).is_ok());

    for attr in ["Recipient", "InResponseTo", "NotOnOrAfter"] {
        let a = with_scd(|el| drop_attr(el, attr));
        assert!(
            signed_process(&a).is_err(),
            "missing SubjectConfirmationData {attr}"
        );
    }
    // Not a bearer confirmation.
    let a = unsigned_assertion("_assert-1").replace(":cm:bearer", ":cm:sender-vouches");
    assert!(signed_process(&a).is_err(), "non-bearer confirmation");
    // No SubjectConfirmationData at all.
    let a = with_scd(|_| String::new());
    assert!(signed_process(&a).is_err(), "no SubjectConfirmationData");

    // No Conditions at all.
    let a = unsigned_assertion("_assert-1");
    let start = a.find("<saml:Conditions").unwrap();
    let end = a.find("</saml:Conditions>").unwrap() + "</saml:Conditions>".len();
    let no_conditions = format!("{}{}", &a[..start], &a[end..]);
    assert!(signed_process(&no_conditions).is_err(), "no Conditions");
    // Conditions without an AudienceRestriction.
    let start = a.find("<saml:AudienceRestriction>").unwrap();
    let end = a.find("</saml:AudienceRestriction>").unwrap() + "</saml:AudienceRestriction>".len();
    let no_audience = format!("{}{}", &a[..start], &a[end..]);
    assert!(matches!(
        signed_process(&no_audience),
        Err(SsoError::AudienceMismatch)
    ));
}

#[test]
fn a_response_for_another_destination_is_rejected() {
    let certs = vec![idp_cert_pem()];
    let xml = response_xml(&unsigned_assertion("_assert-1")).replace(
        &format!("Destination=\"{ACS_URL}\""),
        "Destination=\"https://evil.example/acs\"",
    );
    assert!(matches!(
        process(&sign_response(&xml), &certs, true),
        Err(SsoError::AudienceMismatch)
    ));
}
