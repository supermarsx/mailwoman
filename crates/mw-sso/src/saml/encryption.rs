//! Encrypted assertion profile from W3C XML Encryption 1.1.
//! The ACS verifies the enclosing Response signature before invoking this code.

use aws_lc_rs::{
    aead::{AES_128_GCM, AES_256_GCM, Aad, LessSafeKey, Nonce, UnboundKey},
    encoding::{AsDer, PublicKeyX509Der},
    rsa::{OAEP_SHA256_MGF1SHA256, OaepPrivateDecryptingKey, PrivateDecryptingKey},
};
use base64::{Engine as _, engine::general_purpose::STANDARD as B64};
use zeroize::Zeroizing;

use super::{c14n::Element, dsig::DSIG_NS};
use crate::{SsoError, admin_wire::FieldError};

const XENC: &str = "http://www.w3.org/2001/04/xmlenc#";
pub(super) const XENC11: &str = "http://www.w3.org/2009/xmlenc11#";
pub(super) const SHA256: &str = "http://www.w3.org/2001/04/xmlenc#sha256";
pub(super) const MGF1_SHA256: &str = "http://www.w3.org/2009/xmlenc11#mgf1sha256";
pub(super) const RSA_OAEP: &str = "http://www.w3.org/2009/xmlenc11#rsa-oaep";
pub(super) const GCM_128: &str = "http://www.w3.org/2009/xmlenc11#aes128-gcm";
pub(super) const GCM_256: &str = "http://www.w3.org/2009/xmlenc11#aes256-gcm";
const XML_ELEMENT: &str = "http://www.w3.org/2001/04/xmlenc#Element";
const IV_LENGTH: usize = 12;
const TAG_LENGTH: usize = 16;
const MAX_PLAINTEXT_BYTES: usize = 256 * 1024;
const MAX_PEM_BYTES: usize = 16 * 1024;

fn invalid_encrypted_assertion() -> SsoError {
    SsoError::TokenValidation("invalid encrypted SAML assertion".into())
}

fn decode_pem(pem: &str, begin: &str, end: &str) -> Option<Vec<u8>> {
    if pem.len() > MAX_PEM_BYTES {
        return None;
    }
    let body = pem.trim().strip_prefix(begin)?.strip_suffix(end)?;
    let b64 = Zeroizing::new(body.split_ascii_whitespace().collect::<String>());
    B64.decode(b64.as_bytes()).ok()
}

#[derive(Debug)]
pub(super) struct Encryption {
    key: OaepPrivateDecryptingKey,
    pub(super) certificate_b64: Option<String>,
}

impl Encryption {
    pub(super) fn new(secret: Option<&[u8]>, cert_pem: Option<&str>) -> Result<Self, FieldError> {
        let pem = secret
            .and_then(|s| std::str::from_utf8(s).ok())
            .ok_or_else(invalid_key)?;
        let der = Zeroizing::new(
            decode_pem(
                pem,
                "-----BEGIN PRIVATE KEY-----",
                "-----END PRIVATE KEY-----",
            )
            .ok_or_else(invalid_key)?,
        );
        let key = PrivateDecryptingKey::from_pkcs8(&der).map_err(|_| invalid_key())?;
        if key.key_size_bits() > 4096 {
            return Err(invalid_key());
        }
        let certificate_b64 = cert_pem
            .map(|pem| matching_certificate(pem, &key))
            .transpose()?;
        Ok(Self {
            key: OaepPrivateDecryptingKey::new(key).map_err(|_| invalid_key())?,
            certificate_b64,
        })
    }

    pub(super) fn decrypt(&self, wrapper: &Element) -> Result<Zeroizing<Vec<u8>>, SsoError> {
        let [data] = exact_children(wrapper, &[(XENC, "EncryptedData")])?;
        if unqualified_attr(data, "Type").is_some_and(|kind| kind != XML_ELEMENT) {
            return Err(invalid_encrypted_assertion());
        }
        let [method, key_info, ciphertext] = exact_children(
            data,
            &[
                (XENC, "EncryptionMethod"),
                (DSIG_NS, "KeyInfo"),
                (XENC, "CipherData"),
            ],
        )?;
        exact_children(method, &[])?;
        let algorithm = match unqualified_attr(method, "Algorithm") {
            Some(GCM_128) => &AES_128_GCM,
            Some(GCM_256) => &AES_256_GCM,
            _ => return Err(invalid_encrypted_assertion()),
        };
        let [encrypted_key] = exact_children(key_info, &[(XENC, "EncryptedKey")])?;
        let [transport, wrapped_key] = exact_children(
            encrypted_key,
            &[(XENC, "EncryptionMethod"), (XENC, "CipherData")],
        )?;
        let [digest, mgf] =
            exact_children(transport, &[(DSIG_NS, "DigestMethod"), (XENC11, "MGF")])?;
        exact_children(digest, &[])?;
        exact_children(mgf, &[])?;
        if unqualified_attr(transport, "Algorithm") != Some(RSA_OAEP)
            || unqualified_attr(digest, "Algorithm") != Some(SHA256)
            || unqualified_attr(mgf, "Algorithm") != Some(MGF1_SHA256)
        {
            return Err(invalid_encrypted_assertion());
        }
        let wrapped_key = cipher_value(wrapped_key, self.key.key_size_bytes())?;
        if wrapped_key.len() != self.key.key_size_bytes() {
            return Err(invalid_encrypted_assertion());
        }
        let mut ciphertext = Zeroizing::new(cipher_value(
            ciphertext,
            MAX_PLAINTEXT_BYTES + IV_LENGTH + TAG_LENGTH,
        )?);
        if ciphertext.len() <= IV_LENGTH + TAG_LENGTH {
            return Err(invalid_encrypted_assertion());
        }
        let mut secret = Zeroizing::new(vec![0; self.key.min_output_size()]);
        let raw_key = self
            .key
            .decrypt(&OAEP_SHA256_MGF1SHA256, &wrapped_key, &mut secret, None)
            .map_err(|_| invalid_encrypted_assertion())?;
        let key = LessSafeKey::new(
            UnboundKey::new(algorithm, raw_key).map_err(|_| invalid_encrypted_assertion())?,
        );
        // XML Encryption 1.1 prepends the 96-bit IV and appends the 128-bit tag.
        let nonce = Nonce::try_assume_unique_for_key(&ciphertext[..IV_LENGTH])
            .map_err(|_| invalid_encrypted_assertion())?;
        let plaintext_len = key
            .open_within(nonce, Aad::empty(), &mut ciphertext, IV_LENGTH..)
            .map_err(|_| invalid_encrypted_assertion())?
            .len();
        ciphertext.truncate(plaintext_len);
        Ok(ciphertext)
    }
}

fn invalid_key() -> FieldError {
    FieldError {
        field: "secret".into(),
        code: "saml_encryption_key_invalid".into(),
        message: "Encrypted SAML requires an unencrypted RSA PKCS#8 private key in PEM (2048 to 4096 bits).".into(),
    }
}

fn invalid_cert() -> FieldError {
    FieldError {
        field: "config.spEncryptionCertPem".into(),
        code: "saml_encryption_cert_invalid".into(),
        message: "Use a public X.509 certificate in PEM format that matches the private key."
            .into(),
    }
}

pub(super) fn public_certificate(
    pem: &str,
) -> Result<(Vec<u8>, x509_cert::Certificate), FieldError> {
    use der::Decode;
    let der = decode_pem(
        pem,
        "-----BEGIN CERTIFICATE-----",
        "-----END CERTIFICATE-----",
    )
    .ok_or_else(invalid_cert)?;
    let cert = x509_cert::Certificate::from_der(&der).map_err(|_| invalid_cert())?;
    Ok((der, cert))
}

fn matching_certificate(pem: &str, key: &PrivateDecryptingKey) -> Result<String, FieldError> {
    use der::Encode;

    let (der, cert) = public_certificate(pem)?;
    let cert_key = cert
        .tbs_certificate()
        .subject_public_key_info()
        .to_der()
        .map_err(|_| invalid_cert())?;
    let expected: PublicKeyX509Der<'_> = key.public_key().as_der().map_err(|_| invalid_cert())?;
    if cert_key != expected.as_ref() {
        return Err(invalid_cert());
    }
    Ok(B64.encode(der))
}

fn unqualified_attr<'a>(element: &'a Element, local: &str) -> Option<&'a str> {
    element
        .attrs
        .iter()
        .find(|attr| attr.prefix.is_empty() && attr.local == local)
        .map(|attr| attr.value.as_str())
}

fn exact_children<'a, const N: usize>(
    node: &'a Element,
    expected: &[(&str, &str); N],
) -> Result<[&'a Element; N], SsoError> {
    let children = node.child_elements().collect::<Vec<_>>();
    if children.len() != N
        || children
            .iter()
            .zip(expected)
            .any(|(child, (ns, name))| child.ns_uri() != *ns || child.local != *name)
    {
        return Err(invalid_encrypted_assertion());
    }
    children
        .try_into()
        .map_err(|_| invalid_encrypted_assertion())
}

fn cipher_value(data: &Element, max_bytes: usize) -> Result<Vec<u8>, SsoError> {
    let [value] = exact_children(data, &[(XENC, "CipherValue")])?;
    exact_children(value, &[])?;
    let text = value.text();
    let base64 = text.split_ascii_whitespace().collect::<String>();
    if base64.len() > max_bytes.div_ceil(3) * 4 {
        return Err(invalid_encrypted_assertion());
    }
    let ciphertext = B64
        .decode(base64)
        .map_err(|_| invalid_encrypted_assertion())?;
    if ciphertext.len() > max_bytes {
        return Err(invalid_encrypted_assertion());
    }
    Ok(ciphertext)
}
