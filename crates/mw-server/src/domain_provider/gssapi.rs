//! Native MIT GSSAPI bindings used by the account-scoped EWS HTTP exchange.
#![allow(unsafe_code)]

use super::{Mechanism, NativeError, Step};
use std::ffi::{c_char, c_int, c_void};
use std::ptr::{null, null_mut};
use std::sync::OnceLock;

type Handle = *mut c_void;
type Status = u32;
const CONTINUE: Status = 1;
const MUTUAL: u32 = 2;
const INTEGRITY: u32 = 32;
const CHANNEL_BOUND: u32 = 2048;

const USER: &[u8] = b"\x2a\x86\x48\x86\xf7\x12\x01\x02\x01\x01";
const SERVICE: &[u8] = b"\x2a\x86\x48\x86\xf7\x12\x01\x02\x01\x04";
const KERBEROS: &[u8] = b"\x2a\x86\x48\x86\xf7\x12\x01\x02\x02";
const NTLM: &[u8] = b"\x2b\x06\x01\x04\x01\x82\x37\x02\x02\x0a";
const SPNEGO: &[u8] = b"\x2b\x06\x01\x05\x05\x02";

#[repr(C)]
struct Buffer {
    length: usize,
    value: Handle,
}

impl Buffer {
    fn input(bytes: &[u8]) -> Self {
        Self {
            length: bytes.len(),
            value: bytes.as_ptr().cast_mut().cast(),
        }
    }

    fn empty() -> Self {
        Self {
            length: 0,
            value: null_mut(),
        }
    }
}

#[repr(C)]
struct Oid {
    length: u32,
    elements: Handle,
}

impl Oid {
    fn new(bytes: &[u8]) -> Self {
        Self {
            length: bytes.len() as u32,
            elements: bytes.as_ptr().cast_mut().cast(),
        }
    }
}

#[repr(C)]
struct OidSet {
    count: usize,
    elements: *const Oid,
}

#[repr(C)]
struct CredentialEntry {
    key: *const c_char,
    value: *const c_char,
}

#[repr(C)]
struct CredentialStore {
    count: u32,
    elements: *const CredentialEntry,
}

#[repr(C)]
struct Bindings {
    initiator_type: u32,
    initiator_address: Buffer,
    acceptor_type: u32,
    acceptor_address: Buffer,
    application_data: Buffer,
}

type Import = unsafe extern "C" fn(*mut Status, *const Buffer, *const Oid, *mut Handle) -> Status;
type Acquire = unsafe extern "C" fn(
    *mut Status,
    Handle,
    *const Buffer,
    u32,
    *const OidSet,
    c_int,
    *mut Handle,
    *mut *mut OidSet,
    *mut u32,
) -> Status;
type AcquireFrom = unsafe extern "C" fn(
    *mut Status,
    Handle,
    u32,
    *const OidSet,
    c_int,
    *const CredentialStore,
    *mut Handle,
    *mut *mut OidSet,
    *mut u32,
) -> Status;
type Release = unsafe extern "C" fn(*mut Status, *mut Handle) -> Status;
type Init = unsafe extern "C" fn(
    *mut Status,
    Handle,
    *mut Handle,
    Handle,
    *const Oid,
    u32,
    u32,
    *const Bindings,
    *const Buffer,
    *mut *const Oid,
    *mut Buffer,
    *mut u32,
    *mut u32,
) -> Status;
type Delete = unsafe extern "C" fn(*mut Status, *mut Handle, *mut Buffer) -> Status;
type ReleaseBuffer = unsafe extern "C" fn(*mut Status, *mut Buffer) -> Status;
type Indicate = unsafe extern "C" fn(*mut Status, *mut *mut OidSet) -> Status;
type ReleaseSet = unsafe extern "C" fn(*mut Status, *mut *mut OidSet) -> Status;
type TestMember =
    unsafe extern "C" fn(*mut Status, *const Oid, *const OidSet, *mut c_int) -> Status;
type Restrict = unsafe extern "C" fn(*mut Status, Handle, *const OidSet) -> Status;

struct Api {
    _library: libloading::Library,
    import: Import,
    acquire: Acquire,
    acquire_from: AcquireFrom,
    release_name: Release,
    release_cred: Release,
    init: Init,
    delete: Delete,
    release_buffer: ReleaseBuffer,
    indicate: Indicate,
    release_set: ReleaseSet,
    test_member: TestMember,
    restrict: Restrict,
}

impl Api {
    fn load() -> Option<Self> {
        // SAFETY: Load the system MIT Kerberos GSSAPI soname and bind signatures
        // from gssapi.h and gssapi_ext.h. It stays loaded for the process lifetime.
        unsafe {
            let library = libloading::Library::new("libgssapi_krb5.so.2").ok()?;
            Some(Self {
                import: *library.get(b"gss_import_name\0").ok()?,
                acquire: *library.get(b"gss_acquire_cred_with_password\0").ok()?,
                acquire_from: *library.get(b"gss_acquire_cred_from\0").ok()?,
                release_name: *library.get(b"gss_release_name\0").ok()?,
                release_cred: *library.get(b"gss_release_cred\0").ok()?,
                init: *library.get(b"gss_init_sec_context\0").ok()?,
                delete: *library.get(b"gss_delete_sec_context\0").ok()?,
                release_buffer: *library.get(b"gss_release_buffer\0").ok()?,
                indicate: *library.get(b"gss_indicate_mechs\0").ok()?,
                release_set: *library.get(b"gss_release_oid_set\0").ok()?,
                test_member: *library.get(b"gss_test_oid_set_member\0").ok()?,
                restrict: *library.get(b"gss_set_neg_mechs\0").ok()?,
                _library: library,
            })
        }
    }

    fn supports(&self, oid: &Oid) -> bool {
        let mut set = null_mut();
        let mut minor = 0;
        let mut present = 0;
        // SAFETY: GSS allocates the result set; the same API releases it.
        unsafe {
            let status = (self.indicate)(&mut minor, &mut set);
            let supported = status == 0
                && !set.is_null()
                && (self.test_member)(&mut minor, oid, set, &mut present) == 0
                && present != 0;
            if !set.is_null() {
                (self.release_set)(&mut minor, &mut set);
            }
            supported
        }
    }
}

pub(super) struct Context {
    api: &'static Api,
    mechanism: Mechanism,
    target: Handle,
    credential: Handle,
    security: Handle,
    _slot: std::sync::Arc<tokio::sync::OwnedSemaphorePermit>,
}

// SAFETY: Each GSSAPI handle belongs to a single operation. Blocking workers
// move the context between steps and require exclusive access to use it.
unsafe impl Send for Context {}

impl Context {
    pub(super) fn acquire(
        mechanism: Mechanism,
        hostname: &str,
        principal: &str,
        password: &str,
        slot: std::sync::Arc<tokio::sync::OwnedSemaphorePermit>,
    ) -> Result<Self, NativeError> {
        if mechanism != Mechanism::Kerberos
            && std::env::var_os("LM_COMPAT_LEVEL")
                .is_some_and(|level| !matches!(level.to_str(), Some("3" | "4" | "5")))
        {
            return Err(NativeError::Unavailable);
        }
        static API: OnceLock<Option<Api>> = OnceLock::new();
        let api = API
            .get_or_init(Api::load)
            .as_ref()
            .ok_or(NativeError::Unavailable)?;
        let mut context = Self {
            api,
            mechanism,
            target: null_mut(),
            credential: null_mut(),
            security: null_mut(),
            _slot: slot,
        };
        let selected = Oid::new(mechanism.oid());
        let used = Oid::new(if mechanism.negotiate() {
            SPNEGO
        } else {
            mechanism.oid()
        });
        if !api.supports(&selected) || !api.supports(&used) {
            return Err(NativeError::Unavailable);
        }
        let set = OidSet {
            count: 1,
            elements: &used,
        };
        let negotiated = OidSet {
            count: 1,
            elements: &selected,
        };
        let mut user = null_mut();
        let mut minor = 0;
        // SAFETY: Inputs borrow live Rust slices for the duration of these calls.
        // GSS allocates any name and credential through its out parameters.
        unsafe {
            let import = (api.import)(
                &mut minor,
                &Buffer::input(principal.as_bytes()),
                &Oid::new(USER),
                &mut user,
            );
            if import != 0 || user.is_null() {
                if !user.is_null() {
                    (api.release_name)(&mut minor, &mut user);
                }
                return Err(NativeError::Rejected);
            }
            let status = if mechanism == Mechanism::Kerberos {
                (api.acquire)(
                    &mut minor,
                    user,
                    &Buffer::input(password.as_bytes()),
                    0,
                    &set,
                    1,
                    &mut context.credential,
                    null_mut(),
                    null_mut(),
                )
            } else {
                // Older gss-ntlmssp releases use a C string for this credential
                // store entry. Give them an explicit, terminated copy.
                let mut secret = zeroize::Zeroizing::new(Vec::with_capacity(password.len() + 1));
                secret.extend_from_slice(password.as_bytes());
                secret.push(0);
                let entry = CredentialEntry {
                    key: c"password".as_ptr(),
                    value: secret.as_ptr().cast(),
                };
                let store = CredentialStore {
                    count: 1,
                    elements: &entry,
                };
                (api.acquire_from)(
                    &mut minor,
                    user,
                    0,
                    &set,
                    1,
                    &store,
                    &mut context.credential,
                    null_mut(),
                    null_mut(),
                )
            };
            (api.release_name)(&mut minor, &mut user);
            if status != 0 || context.credential.is_null() {
                return Err(NativeError::Rejected);
            }
            // An explicit SPNEGO credential is essential. Passing just a
            // Kerberos credential to the SPNEGO mech can make MIT use ambient
            // credentials. Limit the SPNEGO credential to the configured mech
            // before a token can leave this process.
            if mechanism.negotiate()
                && (api.restrict)(&mut minor, context.credential, &negotiated) != 0
            {
                return Err(NativeError::Unavailable);
            }
            let service = format!("HTTP@{hostname}");
            let status = (api.import)(
                &mut minor,
                &Buffer::input(service.as_bytes()),
                &Oid::new(SERVICE),
                &mut context.target,
            );
            if status != 0 || context.target.is_null() {
                return Err(NativeError::Protocol);
            }
        }
        Ok(context)
    }

    pub(super) fn step(&mut self, challenge: &[u8], binding: &[u8]) -> Result<Step, NativeError> {
        let bindings = Bindings {
            initiator_type: 0,
            initiator_address: Buffer::empty(),
            acceptor_type: 0,
            acceptor_address: Buffer::empty(),
            application_data: Buffer::input(binding),
        };
        let input = Buffer::input(challenge);
        let mut output = Buffer::empty();
        let mut selected = null();
        let mut minor = 0;
        let mut flags = 0;
        let request_flags = if self.mechanism == Mechanism::Kerberos {
            MUTUAL | INTEGRITY | CHANNEL_BOUND
        } else {
            INTEGRITY
        };
        let mech = Oid::new(if self.mechanism.negotiate() {
            SPNEGO
        } else {
            NTLM
        });
        // SAFETY: An exclusive context owns its names and creds. Buffers live
        // across the calls. The actual mechanism OID is library-owned.
        unsafe {
            let status = (self.api.init)(
                &mut minor,
                self.credential,
                &mut self.security,
                self.target,
                &mech,
                request_flags,
                0,
                &bindings,
                if challenge.is_empty() { null() } else { &input },
                &mut selected,
                &mut output,
                &mut flags,
                null_mut(),
            );
            let token = if output.length == 0 {
                Ok(Vec::new())
            } else if output.length > super::MAX_TOKEN || output.value.is_null() {
                Err(NativeError::Protocol)
            } else {
                Ok(std::slice::from_raw_parts(output.value.cast::<u8>(), output.length).to_vec())
            };
            if !output.value.is_null() {
                (self.api.release_buffer)(&mut minor, &mut output);
            }
            if status != 0 && status != CONTINUE {
                return Err(NativeError::Rejected);
            }
            let token = token?;
            if self.mechanism != Mechanism::Kerberos && !ntlm_v2_only(&token) {
                return Err(NativeError::Rejected);
            }
            if status == 0 {
                let expected = self.mechanism.oid();
                if selected.is_null()
                    || (*selected).length as usize != expected.len()
                    || (*selected).elements.is_null()
                    || std::slice::from_raw_parts((*selected).elements.cast::<u8>(), expected.len())
                        != expected
                    || (self.mechanism == Mechanism::Kerberos && flags & MUTUAL == 0)
                {
                    return Err(NativeError::Rejected);
                }
            }
            Ok(Step {
                token,
                complete: status == 0,
            })
        }
    }
}

// NTLM may appear as the raw mechanism token or as an OCTET STRING inside
// SPNEGO. The NT response in a Type 3 message must carry an NTLMv2 proof and
// the NTLMv2 response blob rather than the 24-byte NTLMv1 response.
fn ntlm_v2_only(token: &[u8]) -> bool {
    let signature = b"NTLMSSP\0\x03\0\0\0";
    let Some(offset) = token
        .windows(signature.len())
        .position(|window| window == signature)
    else {
        return true;
    };
    let message = &token[offset..];
    let Some(fields) = message.get(20..28) else {
        return false;
    };
    let length = usize::from(u16::from_le_bytes([fields[0], fields[1]]));
    let offset = u32::from_le_bytes([fields[4], fields[5], fields[6], fields[7]]) as usize;
    offset >= 64
        && length >= 48
        && offset
            .checked_add(length)
            .is_some_and(|end| end <= message.len())
        && message.get(offset + 16..offset + 20) == Some(b"\x01\x01\0\0")
}

impl Drop for Context {
    fn drop(&mut self) {
        let mut minor = 0;
        // SAFETY: The handles came from this API and are owned by this context.
        unsafe {
            if !self.security.is_null() {
                (self.api.delete)(&mut minor, &mut self.security, null_mut());
            }
            if !self.credential.is_null() {
                (self.api.release_cred)(&mut minor, &mut self.credential);
            }
            if !self.target.is_null() {
                (self.api.release_name)(&mut minor, &mut self.target);
            }
        }
    }
}

impl Mechanism {
    fn oid(self) -> &'static [u8] {
        match self {
            Self::Kerberos => KERBEROS,
            Self::Ntlm | Self::NegotiateNtlm => NTLM,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn raw_and_spnego_authenticate_tokens_require_the_ntlm_v2_blob() {
        let mut authenticate = [0; 112];
        authenticate[..12].copy_from_slice(b"NTLMSSP\0\x03\0\0\0");
        authenticate[20..22].copy_from_slice(&48u16.to_le_bytes());
        authenticate[24..28].copy_from_slice(&64u32.to_le_bytes());
        authenticate[80..84].copy_from_slice(b"\x01\x01\0\0");
        assert!(ntlm_v2_only(&authenticate));
        assert!(ntlm_v2_only(&[&[0xa1, 0x7f][..], &authenticate].concat()));
        authenticate[20..22].copy_from_slice(&24u16.to_le_bytes());
        assert!(!ntlm_v2_only(&authenticate));
        assert!(!ntlm_v2_only(b"NTLMSSP\0\x03\0\0\0"));
    }
}
