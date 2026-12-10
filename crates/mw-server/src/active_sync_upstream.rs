//! Host-owned transport for an operator-selected upstream ActiveSync endpoint.

use std::{fmt, num::NonZeroU32, sync::Arc};

use base64::{Engine as _, engine::general_purpose::STANDARD};
use mw_activesync::{
    folder_sync,
    hierarchy::Hierarchy,
    options::{Capabilities, Profile, SERVICE_PATH, WBXML_CONTENT_TYPE},
    provision::{self, POLICY_TYPE, PolicyAcknowledgment},
    query::{Command, ProtocolVersion},
    settings,
};
use mw_egress::{OutBody, PluginHttp, ResponseMetadata, TrafficClass};
use reqwest::Url;
use zeroize::{Zeroize, Zeroizing};

use crate::active_sync_oauth::{self, ExchangeGrant, ExchangeOnline};

const VERSION: ProtocolVersion = ProtocolVersion::V16_1;
const DEVICE_TYPE: &str = "Mailwoman";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Error {
    Configuration,
    Credentials,
    Egress,
    Http(u16),
    Status(u16),
    Protocol,
    Unsupported,
    UnsupportedPolicy,
    TooLarge,
}

impl fmt::Display for Error {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Configuration => out.write_str("invalid ActiveSync configuration"),
            Self::Credentials => out.write_str("ActiveSync credentials are unavailable or expired"),
            Self::Egress => out.write_str("ActiveSync upstream connection failed or was refused"),
            Self::Http(status) => write!(out, "ActiveSync upstream HTTP status {status}"),
            Self::Status(status) => write!(out, "ActiveSync upstream protocol status {status}"),
            Self::Protocol => out.write_str("invalid ActiveSync upstream response"),
            Self::Unsupported => out.write_str("ActiveSync 16.1 mailbox reading is unavailable"),
            Self::UnsupportedPolicy => {
                out.write_str("ActiveSync upstream requires an unsupported device policy")
            }
            Self::TooLarge => out.write_str("ActiveSync data exceeds the upstream transport limit"),
        }
    }
}

impl std::error::Error for Error {}

pub(crate) enum Credential {
    Basic(Zeroizing<String>),
    #[cfg(test)]
    Bearer(Zeroizing<String>),
}

enum Authorization {
    Static(Zeroizing<String>),
    ExchangeOnline {
        binding: ExchangeOnline,
        grant: Arc<ExchangeGrant>,
    },
}

pub(crate) struct Client {
    store: mw_store::Store,
    endpoint: Url,
    policy_domain: String,
    username: String,
    device_id: String,
    authorization: Authorization,
    additional_roots: Vec<Vec<u8>>,
}

pub(crate) struct OpenedMailbox {
    pub(crate) policy_key: Option<NonZeroU32>,
    pub(crate) folders: Hierarchy,
    capabilities: Capabilities,
}

impl fmt::Debug for Client {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        out.debug_struct("ActiveSyncClient").finish_non_exhaustive()
    }
}

impl Client {
    pub(crate) fn for_on_premises(
        store: mw_store::Store,
        endpoint: Url,
        policy_domain: String,
        username: String,
        device_id: String,
        password: Zeroizing<String>,
        additional_roots: Vec<Vec<u8>>,
    ) -> Result<Self, Error> {
        let endpoint =
            active_sync_oauth::on_premises_endpoint(endpoint).map_err(|_| Error::Configuration)?;
        Self::new(
            store,
            endpoint,
            policy_domain,
            username,
            device_id,
            Credential::Basic(password),
            additional_roots,
        )
    }

    pub(crate) fn for_exchange_online(
        store: mw_store::Store,
        binding: ExchangeOnline,
        grant: Arc<ExchangeGrant>,
        policy_domain: String,
        username: String,
        device_id: String,
    ) -> Result<Self, Error> {
        let endpoint = binding.service_endpoint();
        grant
            .authorization_for(&binding, &endpoint)
            .map_err(|_| Error::Credentials)?;
        Self::with_authorization(
            store,
            endpoint,
            policy_domain,
            username,
            device_id,
            Authorization::ExchangeOnline { binding, grant },
            Vec::new(),
        )
    }

    fn new(
        store: mw_store::Store,
        endpoint: Url,
        policy_domain: String,
        username: String,
        device_id: String,
        credential: Credential,
        additional_roots: Vec<Vec<u8>>,
    ) -> Result<Self, Error> {
        let authorization = match credential {
            Credential::Basic(secret) if !secret.is_empty() && !username.contains(':') => {
                let pair = Zeroizing::new(format!("{username}:{}", secret.as_str()));
                let mut header = Zeroizing::new(String::from("Basic "));
                STANDARD.encode_string(pair.as_bytes(), &mut header);
                header
            }
            #[cfg(test)]
            Credential::Bearer(token)
                if !token.is_empty() && token.bytes().all(|byte| byte.is_ascii_graphic()) =>
            {
                Zeroizing::new(format!("Bearer {}", token.as_str()))
            }
            _ => return Err(Error::Configuration),
        };
        if authorization.len() > 16_384 {
            return Err(Error::Configuration);
        }
        Self::with_authorization(
            store,
            endpoint,
            policy_domain,
            username,
            device_id,
            Authorization::Static(authorization),
            additional_roots,
        )
    }

    fn with_authorization(
        store: mw_store::Store,
        mut endpoint: Url,
        policy_domain: String,
        username: String,
        device_id: String,
        authorization: Authorization,
        additional_roots: Vec<Vec<u8>>,
    ) -> Result<Self, Error> {
        if endpoint.scheme() != "https"
            || endpoint.host_str().is_none()
            || !endpoint.username().is_empty()
            || endpoint.password().is_some()
            || endpoint.query().is_some()
            || endpoint.fragment().is_some()
            || policy_domain.is_empty()
            || username.is_empty()
            || username.len() > 320
            || username.chars().any(|ch| ch.is_control())
            || !(1..=32).contains(&device_id.len())
            || !device_id.bytes().all(|byte| byte.is_ascii_alphanumeric())
        {
            return Err(Error::Configuration);
        }
        if endpoint.path() == "/" {
            endpoint.set_path(SERVICE_PATH);
        }
        Ok(Self {
            store,
            endpoint,
            policy_domain,
            username,
            device_id,
            authorization,
            additional_roots,
        })
    }

    pub(crate) async fn options(&self) -> Result<Capabilities, Error> {
        let metadata = ResponseMetadata::default();
        self.exchange(self.endpoint.clone(), None, None, &metadata)
            .await?;
        let headers = metadata.active_sync_headers().ok_or(Error::Protocol)?;
        Capabilities::from_headers(headers.versions.as_deref(), headers.commands.as_deref())
            .map_err(|_| Error::Protocol)
    }

    /// Validate mailbox access and obtain the first usable folder state. When
    /// the provider requires enrollment, acknowledge only an accepted policy.
    pub(crate) async fn open(
        &self,
        mut policy_key: Option<NonZeroU32>,
    ) -> Result<OpenedMailbox, Error> {
        let caps = self.options().await?;
        if caps
            .negotiate(&[Profile {
                version: VERSION,
                required_commands: &[Command::FolderSync, Command::Sync, Command::ItemOperations],
            }])
            .is_none()
        {
            return Err(Error::Unsupported);
        }
        let folders = match self.initial_folders(policy_key).await {
            Err(Error::Http(449) | Error::Status(142..=144))
                if caps.supports_command(Command::Provision) =>
            {
                let key = self.provision().await?;
                policy_key = Some(key);
                self.initial_folders(policy_key).await?
            }
            other => other?,
        };
        Ok(OpenedMailbox {
            policy_key,
            folders,
            capabilities: caps,
        })
    }

    /// Prepare a runtime through upstream-owned identity and capability
    /// evidence. The caller owns durable account/provider activation.
    pub(crate) async fn open_runtime(
        self: Arc<Self>,
        expected_address: &str,
        policy_key: Option<NonZeroU32>,
    ) -> Result<(mw_engine::account::AccountRuntime, Option<NonZeroU32>), Error> {
        let opened = self.open(policy_key).await?;
        if !opened.capabilities.supports_command(Command::Settings) {
            return Err(Error::Unsupported);
        }
        let request = settings::Request::UserInformationGet
            .encode()
            .map_err(|_| Error::Protocol)?;
        let reply = self
            .command(Command::Settings, opened.policy_key, &request)
            .await?;
        let settings::Response::UserInformation(accounts) =
            settings::Response::decode(&reply).map_err(|_| Error::Protocol)?
        else {
            return Err(Error::Protocol);
        };
        let mut defaults = accounts
            .into_iter()
            .filter(|account| account.account_id.is_none());
        let identity = defaults.next().ok_or(Error::Protocol)?;
        if defaults.next().is_some() || !identity_constraints(&identity, expected_address) {
            return Err(Error::Credentials);
        }
        let primary = identity.primary_smtp_address.ok_or(Error::Protocol)?;
        let backend = Arc::new(crate::active_sync_upstream_backend::ActiveSyncBackend::new(
            self.clone(),
            opened.policy_key,
            opened.folders,
        ));
        let can_submit = identity.send_disabled != Some(true)
            && opened.capabilities.supports_command(Command::SendMail);
        let submitter: Arc<dyn mw_engine::account::MailSubmitter> = if can_submit {
            Arc::new(
                crate::active_sync_upstream_send::ActiveSyncSubmitter::new(
                    self,
                    primary.clone(),
                    opened.policy_key,
                    &opened.capabilities,
                )
                .map_err(|_| Error::Configuration)?,
            )
        } else {
            Arc::new(ReadOnlySubmitter)
        };
        Ok((
            mw_engine::account::AccountRuntime::new(backend, submitter, primary)
                .with_upstream_sender_authority(can_submit),
            opened.policy_key,
        ))
    }

    async fn initial_folders(&self, policy_key: Option<NonZeroU32>) -> Result<Hierarchy, Error> {
        let hierarchy = Hierarchy::initial();
        let request = hierarchy.next_request();
        let body = request.encode().map_err(|_| Error::Protocol)?;
        let bytes = self.command(Command::FolderSync, policy_key, &body).await?;
        let response =
            folder_sync::Response::decode(&bytes, VERSION).map_err(|_| Error::Protocol)?;
        if response.status != folder_sync::SUCCESS {
            return Err(Error::Status(response.status));
        }
        hierarchy
            .apply(&request, response)
            .map_err(|_| Error::Protocol)
    }

    async fn provision(&self) -> Result<NonZeroU32, Error> {
        let request = provision::Request::Initial {
            device: provision::DeviceInformation::new(DEVICE_TYPE),
            policy_type: POLICY_TYPE.to_owned(),
        };
        let reply = self.exchange_provision(request, None).await?;
        let temporary_key = reply.policy_key.ok_or(Error::Protocol)?;
        crate::active_sync_upstream_policy::check(&reply.document.ok_or(Error::Protocol)?)
            .map_err(|_| Error::UnsupportedPolicy)?;
        let request = provision::Request::Acknowledge {
            temporary_policy_key: temporary_key,
            result: PolicyAcknowledgment::Applied,
            policy_type: POLICY_TYPE.to_owned(),
        };
        let reply = self
            .exchange_provision(request, Some(temporary_key))
            .await?;
        if reply.document.is_some() {
            return Err(Error::Protocol);
        }
        reply.policy_key.ok_or(Error::Protocol)
    }

    async fn exchange_provision(
        &self,
        request: provision::Request,
        key: Option<NonZeroU32>,
    ) -> Result<provision::ServerPolicy, Error> {
        let bytes = request.encode().map_err(|_| Error::Protocol)?;
        let bytes = self.command(Command::Provision, key, &bytes).await?;
        let response = provision::ServerResponse::decode(&bytes).map_err(|_| Error::Protocol)?;
        if response.wipe.is_some() {
            return Err(Error::UnsupportedPolicy);
        }
        if response.status != 1 {
            return Err(Error::Status(u16::from(response.status)));
        }
        if response.device_status.is_some_and(|status| status != 1) {
            return Err(Error::UnsupportedPolicy);
        }
        let policy = response.policy.ok_or(Error::Protocol)?;
        if policy.policy_type != POLICY_TYPE || policy.status != 1 {
            return Err(Error::UnsupportedPolicy);
        }
        Ok(policy)
    }

    pub(crate) async fn command(
        &self,
        command: Command,
        policy_key: Option<NonZeroU32>,
        body: &[u8],
    ) -> Result<Vec<u8>, Error> {
        let metadata = ResponseMetadata::default();
        self.exchange(self.command_url(command), Some(body), policy_key, &metadata)
            .await
    }

    fn command_url(&self, command: Command) -> Url {
        let mut url = self.endpoint.clone();
        url.query_pairs_mut()
            .append_pair("Cmd", command.as_str())
            .append_pair("User", &self.username)
            .append_pair("DeviceId", &self.device_id)
            .append_pair("DeviceType", DEVICE_TYPE);
        url
    }

    async fn exchange(
        &self,
        url: Url,
        body: Option<&[u8]>,
        policy_key: Option<NonZeroU32>,
        metadata: &ResponseMetadata,
    ) -> Result<Vec<u8>, Error> {
        let dynamic;
        let authorization = match &self.authorization {
            Authorization::Static(value) => value.as_str(),
            Authorization::ExchangeOnline { binding, grant } => {
                dynamic = grant
                    .authorization_for(binding, &url)
                    .map_err(|_| Error::Credentials)?;
                dynamic.as_str()
            }
        };
        let mut headers = RequestHeaders(vec![("Authorization".into(), authorization.to_string())]);
        let method = if body.is_some() {
            headers
                .0
                .push(("Content-Type".into(), WBXML_CONTENT_TYPE.into()));
            headers
                .0
                .push(("MS-ASProtocolVersion".into(), VERSION.as_str().into()));
            headers.0.push((
                "X-MS-PolicyKey".into(),
                policy_key.map_or(0, NonZeroU32::get).to_string(),
            ));
            "POST"
        } else {
            "OPTIONS"
        };
        let operation = mw_egress::plan::Request::plugin(
            TrafficClass::Plugins,
            PluginHttp {
                connection: None,
                method,
                headers: &headers.0,
                additional_roots: &self.additional_roots,
            },
            body.map(|bytes| OutBody {
                content_type: WBXML_CONTENT_TYPE,
                bytes,
            }),
        )
        .map_err(map_egress)?
        .for_domain(&self.policy_domain)
        .capture_response(metadata)
        .response_limit(if body.is_some() {
            mw_egress::MAX_IMAGE_BYTES
        } else {
            64 * 1024
        });
        let plan = crate::image_proxy::load_plan(&self.store)
            .await
            .map_err(|_| Error::Egress)?;
        let response = mw_egress::plan::send_with(&plan, url, &operation).await;
        let bytes = response.outcome.map_err(map_egress)?;
        let status = metadata.snapshot().ok_or(Error::Protocol)?.status;
        if status != 200 {
            return Err(Error::Http(status));
        }
        if body.is_some()
            && !bytes.is_empty()
            && !response.content_type.as_deref().is_some_and(|media| {
                media
                    .split(';')
                    .next()
                    .is_some_and(|value| value.trim().eq_ignore_ascii_case(WBXML_CONTENT_TYPE))
            })
        {
            return Err(Error::Protocol);
        }
        Ok(bytes)
    }
}

fn identity_constraints(account: &settings::Account, expected: &str) -> bool {
    account
        .primary_smtp_address
        .as_deref()
        .is_some_and(|primary| {
            mw_mime::validate_mailbox(primary).is_ok()
                && (primary.eq_ignore_ascii_case(expected)
                    || account
                        .aliases
                        .iter()
                        .any(|alias| alias.eq_ignore_ascii_case(expected)))
        })
}

struct ReadOnlySubmitter;

#[async_trait::async_trait]
impl mw_engine::account::MailSubmitter for ReadOnlySubmitter {
    async fn submit(
        &self,
        _: mw_smtp::Outgoing,
    ) -> mw_engine::backend::Result<mw_smtp::SubmissionResult> {
        Err(mw_engine::backend::EngineError::Unsupported(
            "ActiveSync SendMail is unavailable for this account".into(),
        ))
    }
}

struct RequestHeaders(Vec<(String, String)>);

impl Drop for RequestHeaders {
    fn drop(&mut self) {
        for (_, value) in &mut self.0 {
            value.zeroize();
        }
    }
}

fn map_egress(error: mw_egress::Refusal) -> Error {
    match error {
        mw_egress::Refusal::TooLarge => Error::TooLarge,
        mw_egress::Refusal::Status(status) => Error::Http(status),
        _ => Error::Egress,
    }
}

#[cfg(test)]
#[path = "active_sync_upstream_tests.rs"]
mod tests;
