//! `ProxyConfig::current` before and after `ProxyConfig::freeze` (t121-p2).
//!
//! Its own test binary, so changing the process environment here cannot race
//! another test's reading of it. One test function for the same reason.
use http::HeaderMap;
use mw_protection::proxy::{
    FORWARDED_MODE_ENV, ForwardedMode, ProxyConfig, TRUSTED_PROXIES_ENV, resolve,
};
use std::net::IpAddr;

fn ip(s: &str) -> IpAddr {
    s.parse().unwrap()
}

fn set(mode: &str, trusted: &str) {
    // SAFETY: this binary has one test and no other thread reads the environment.
    unsafe {
        std::env::set_var(FORWARDED_MODE_ENV, mode);
        std::env::set_var(TRUSTED_PROXIES_ENV, trusted);
    }
}

#[test]
fn current_follows_the_environment_until_frozen_then_keeps_the_frozen_reading() {
    let mut headers = HeaderMap::new();
    headers.insert("x-forwarded-for", "203.0.113.9".parse().unwrap());
    let proxy = ip("10.0.0.2");

    // Not frozen: every call reads the environment, as `from_env` always did.
    set("off", "");
    assert_eq!(ProxyConfig::current().mode, ForwardedMode::Off);
    assert_eq!(resolve(&ProxyConfig::current(), proxy, &headers), proxy);
    set("xff", "10.0.0.0/8");
    assert_eq!(ProxyConfig::current().mode, ForwardedMode::Xff);
    assert!(ProxyConfig::current().is_trusted(proxy));
    assert_eq!(
        resolve(&ProxyConfig::current(), proxy, &headers),
        ip("203.0.113.9")
    );

    // Frozen: the reading at the freeze is the one in force, whatever the
    // environment says afterwards (production never changes it after freezing).
    ProxyConfig::freeze();
    set("off", "");
    let frozen = ProxyConfig::current();
    assert_eq!(frozen.mode, ForwardedMode::Xff);
    assert!(frozen.is_trusted(proxy));
    assert!(
        !frozen.is_trusted(ip("192.0.2.1")),
        "the frozen list is not widened"
    );
    assert_eq!(resolve(&frozen, proxy, &headers), ip("203.0.113.9"));
    // An untrusted peer's header is still ignored under the frozen config.
    assert_eq!(resolve(&frozen, ip("192.0.2.1"), &headers), ip("192.0.2.1"));
    // `from_env` itself still reads the environment.
    assert_eq!(ProxyConfig::from_env().mode, ForwardedMode::Off);
    // A second freeze keeps the first reading.
    ProxyConfig::freeze();
    assert_eq!(ProxyConfig::current().mode, ForwardedMode::Xff);
    assert!(matches!(
        ProxyConfig::current(),
        std::borrow::Cow::Borrowed(_)
    ));
}
