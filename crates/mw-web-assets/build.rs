//! `MW_EMBED_SPA=0` compiles this crate without the web client (`apps/web/dist`)
//! embedded; `web()` then returns `None` and `web_paths()` is empty, as for a
//! checkout whose `dist` holds only the placeholder. The pinned PDF viewer stays
//! embedded either way.
//!
//! Used by `scripts/bundle-server.*`: the self-contained desktop shell shows its
//! own embedded copy of the web client and talks to the bundled server only as an
//! API server over loopback, so a second copy inside that server was unused bytes
//! (~67 MB on Linux, t141 2026-12-08). Unset or `1` keeps the embed (default).

fn main() {
    println!("cargo::rustc-check-cfg=cfg(mw_no_embedded_spa)");
    println!("cargo::rerun-if-changed=build.rs");
    println!("cargo::rerun-if-env-changed=MW_EMBED_SPA");
    match std::env::var("MW_EMBED_SPA").as_deref() {
        Err(_) | Ok("") | Ok("1") => {}
        Ok("0") => println!("cargo::rustc-cfg=mw_no_embedded_spa"),
        Ok(other) => panic!("MW_EMBED_SPA must be 0 or 1, not {other:?}"),
    }
}
