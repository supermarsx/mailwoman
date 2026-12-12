//! Remote operator client. The server remains the authority for authentication and RBAC.

use anyhow::{Context, Result, bail, ensure};
use clap::{Parser, ValueEnum};
use reqwest::{Client, Method, Url, redirect};
use serde::Deserialize;
use serde_json::{Value, json};
use std::io::{self, BufRead, IsTerminal, Write};
use std::path::PathBuf;
use std::time::Duration;

#[derive(Parser)]
#[command(
    version,
    about = "Read Mailwoman admin data over HTTPS without server database access"
)]
struct Args {
    /// Complete admin base URL, including any deployment path, e.g. https://mail.example/admin
    #[arg(long)]
    admin_url: String,
    #[arg(long)]
    username: String,
    /// Read password as the first line of stdin, and TOTP as the second line if required.
    #[arg(long, required = true)]
    credentials_stdin: bool,
    /// Optional PEM root CA for a privately managed Mailwoman deployment.
    #[arg(long)]
    ca_certificate: Option<PathBuf>,
    #[arg(value_enum)]
    command: Operation,
}

#[derive(Clone, Copy, ValueEnum)]
enum Operation {
    Whoami,
    Capabilities,
    Users,
    Domains,
    Audit,
}

impl Operation {
    fn path(self) -> &'static str {
        match self {
            Self::Whoami => "me",
            Self::Capabilities => "capabilities",
            Self::Users => "users",
            Self::Domains => "domains",
            Self::Audit => "audit",
        }
    }
}

fn admin_base(input: &str) -> Result<Url> {
    let mut url = Url::parse(input).context("invalid admin URL")?;
    ensure!(
        url.scheme() == "https"
            && url.host().is_some()
            && url.username().is_empty()
            && url.password().is_none()
            && url.query().is_none()
            && url.fragment().is_none()
            && url.path() != "/",
        "provide an HTTPS admin URL with a path, without credentials, query, or fragment"
    );
    url.path_segments_mut()
        .map_err(|()| anyhow::anyhow!("invalid admin URL path"))?
        .pop_if_empty()
        .push("");
    Ok(url)
}

fn credential(input: &mut impl BufRead, label: &str) -> Result<String> {
    let mut value = String::new();
    input.read_line(&mut value)?;
    let value = value.trim_end_matches(['\r', '\n']);
    ensure!(!value.is_empty(), "missing {label} on stdin");
    Ok(value.to_string())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Login {
    csrf_token: Option<String>,
    pending_token: Option<String>,
    #[serde(default)]
    twofa_required: bool,
    #[serde(default)]
    factors: Vec<String>,
}

async fn call(
    client: &Client,
    base: &Url,
    method: Method,
    path: &str,
    payload: Option<Value>,
    csrf: Option<&str>,
) -> Result<Value> {
    let mut req = client
        .request(method, base.join(path)?)
        .header("accept", "application/json");
    if let Some(payload) = payload {
        req = req.json(&payload);
    }
    if let Some(csrf) = csrf {
        req = req
            .header("x-csrf-token", csrf)
            .header("origin", base.origin().ascii_serialization());
    }
    let mut response = req.send().await.context("admin API request failed")?;
    let status = response.status();
    ensure!(
        status.is_success(),
        "{path}: HTTP {status}; check the URL, admin permissions and sign-in policy"
    );
    if status == reqwest::StatusCode::NO_CONTENT {
        return Ok(Value::Null);
    }
    let mut data = Vec::new();
    const MAX_RESPONSE: usize = 16 * 1024 * 1024;
    while let Some(chunk) = response.chunk().await? {
        ensure!(
            chunk.len() <= MAX_RESPONSE - data.len(),
            "admin response exceeds 16 MiB"
        );
        data.extend_from_slice(&chunk);
    }
    serde_json::from_slice(&data)
        .with_context(|| format!("{path}: expected an admin API JSON response"))
}

#[tokio::main]
async fn main() -> Result<()> {
    let args = Args::parse();
    let base = admin_base(&args.admin_url)?;
    let mut builder = Client::builder()
        .https_only(true)
        .redirect(redirect::Policy::none())
        .cookie_store(true)
        .timeout(Duration::from_secs(30));
    if let Some(path) = args.ca_certificate {
        let pem = std::fs::read(path).context("could not read the custom CA certificate")?;
        builder = builder.add_root_certificate(reqwest::Certificate::from_pem(&pem)?);
    }
    let client = builder.build()?;
    ensure!(
        !io::stdin().is_terminal(),
        "pipe credentials from a password prompt or a secret provider; do not type them into an echoing terminal"
    );
    let mut input = io::stdin().lock();
    let password = credential(&mut input, "admin password")?;
    let mut login: Login = serde_json::from_value(
        call(
            &client,
            &base,
            Method::POST,
            "login",
            Some(json!({
                "username": args.username,
                "password": password
            })),
            None,
        )
        .await?,
    )?;
    if login.twofa_required {
        if !login.factors.iter().any(|factor| factor == "totp") {
            bail!(
                "this account needs a factor not supported by this client; use the web admin console"
            );
        }
        let code = credential(&mut input, "TOTP code")?;
        let pending = login
            .pending_token
            .context("server omitted the sign-in challenge")?;
        login = serde_json::from_value(
            call(
                &client,
                &base,
                Method::POST,
                "login/totp",
                Some(json!({
                    "pendingToken": pending,
                    "code": code
                })),
                None,
            )
            .await?,
        )?;
    }
    let csrf = login
        .csrf_token
        .context("no admin session returned; check the server sign-in policy")?;
    let result = call(&client, &base, Method::GET, args.command.path(), None, None).await;
    let logout = call(&client, &base, Method::POST, "logout", None, Some(&csrf)).await;
    if logout.is_err() {
        eprintln!("Warning: sign-out could not be confirmed; the server session will expire.");
    }
    let mut output = io::stdout().lock();
    serde_json::to_writer_pretty(&mut output, &result?)?;
    writeln!(output)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_admin_https_base_and_same_origin_paths() {
        let base = admin_base("https://example.test/mail/control/").unwrap();
        assert_eq!(
            base.join(Operation::Whoami.path()).unwrap().as_str(),
            "https://example.test/mail/control/me"
        );
        for bad in [
            "http://example.test/admin",
            "https://example.test",
            "https://user:pass@example.test/admin",
            "https://example.test/admin?x=y",
            "https://example.test/admin#x",
        ] {
            assert!(admin_base(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn stdin_preserves_password_spaces_and_accepts_windows_newlines() {
        let mut stdin = &b" leading and trailing \r\n123456\r\n"[..];
        assert_eq!(
            credential(&mut stdin, "password").unwrap(),
            " leading and trailing "
        );
        assert_eq!(credential(&mut stdin, "TOTP").unwrap(), "123456");
        assert!(credential(&mut stdin, "TOTP").is_err());
    }
}
