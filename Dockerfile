# syntax=docker/dockerfile:1.7
#
# Mailwoman multi-stage build (SPEC §7.5: minimal, non-root runtime).
#
#   web     -> builds the SolidJS SPA (apps/web/dist)
#   build   -> compiles the Rust workspace (release), independently of the SPA
#   runtime -> production image: mailwoman + mw-render only, distroless non-root
#   mock    -> dev/E2E image: mw-mock-jmap (+ mailwoman for its healthcheck)
#
# The deployment script selects `runtime-static`. The dev compose stack selects
# `mock` explicitly; `runtime` remains available for distroless deployments.
# Use `runtime-gssapi` for Exchange installations using native GSSAPI.
#
# Every base image is named by tag AND digest (`name:tag@sha256:<index digest>`),
# so a rebuild uses the same bytes until the digest is changed here.
# scripts/check-image-pins.sh fails on a FROM without one; Dependabot
# (.github/dependabot.yml) opens a pull request when a tag's digest moves.

# ---------------------------------------------------------------------------
# Stage 1 — web: build the SPA. apps/web is a self-contained pnpm project
# (its own pnpm-workspace.yaml + pnpm-lock.yaml live under apps/web/).
# ---------------------------------------------------------------------------
ARG MW_BUILD_REVISION
ARG MW_BUILD_RELEASE_TAG=
FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS web
RUN corepack enable
WORKDIR /web
# Copy manifests first so `pnpm install` layer caches on unchanged deps.
COPY apps/web/package.json apps/web/pnpm-lock.yaml apps/web/pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile
# Only production build inputs: browser tests, reports and local fixture builds
# must neither enter this layer nor invalidate it when they change.
COPY apps/web/src ./src
COPY apps/web/public ./public
COPY apps/web/locales ./locales
COPY apps/web/scripts ./scripts
COPY apps/web/index.html apps/web/vite.config.ts apps/web/tsconfig.json ./
COPY docs /docs
# Hidden source maps: embedded for the server's stack-trace resolver, never served.
ARG MW_SOURCEMAP=hidden
RUN --mount=type=cache,id=mailwoman-web-transform-v1,target=/web/node_modules/.vite,sharing=shared \
    MW_SOURCEMAP=$MW_SOURCEMAP pnpm build && test -s dist/sw.js
# -> /web/dist

# ---------------------------------------------------------------------------
# web-image: the SPA as both server images ship it (t141, 2026-12-08).
#  * The PDF viewer's raw files and pdf.worker.mjs are left out: the server
#    always serves the copies embedded in its binary (crates/mw-server/src/
#    pdf_assets.rs). Their .gz/.br copies stay; the server checks each one
#    against the embedded bytes before it uses it.
#  * Hidden source maps are stored as <file>.map.br (brotli quality 5, ~1 s);
#    the stack-trace resolver reads them (client_errors.rs load_source_map).
#    Maps are never served, in either form.
# ---------------------------------------------------------------------------
FROM web AS web-image
RUN find dist/pdfjs -type f ! -name '*.gz' ! -name '*.br' -delete \
    && rm -f dist/pdf.worker.mjs \
    && find dist -type f -name '*.map' -exec node -e ' \
         const fs = require("fs"), zlib = require("zlib"); \
         const quality = { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }; \
         for (const file of process.argv.slice(1)) { \
           fs.writeFileSync(file + ".br", zlib.brotliCompressSync(fs.readFileSync(file), quality)); \
           fs.unlinkSync(file); \
         }' {} +

# Only the scratch image stores catalog/manual JSON in its gzip sidecar.
# The original names remain as verified identity descriptors for discovery.
FROM web-image AS web-static
RUN node scripts/packStaticJson.mjs dist

# ---------------------------------------------------------------------------
# Rust inputs are isolated from web/docs/deploy changes. Docker images serve the
# separately packaged SPA through the existing MW_WEB_DIR path; standalone Rust
# builds retain their embedded-asset support. UI-only deploys reuse the Rust layer.
# Both build stages need every workspace manifest, even for unselected members.
# ---------------------------------------------------------------------------
FROM scratch AS rust-source
COPY Cargo.toml Cargo.lock rust-toolchain.toml security.md /src/
COPY .cargo /src/.cargo
COPY vendor /src/vendor
COPY crates /src/crates
COPY plugins /src/plugins
COPY apps/desktop/src-tauri /src/apps/desktop/src-tauri
COPY apps/mobile/src-tauri /src/apps/mobile/src-tauri
COPY apps/web/pnpm-lock.yaml /src/apps/web/pnpm-lock.yaml
# Include the inert placeholder in the immutable input, never mutate mirrored sources.
COPY apps/web/dist/.gitkeep /src/apps/web/dist/.gitkeep
# The server embeds this inert shell independently of optional SPA assets.
COPY apps/web/public/workspace-popup.html /src/apps/web/public/workspace-popup.html
# The PDF viewer is embedded whole (entry document, bootstrap, CSS, library, cmaps,
# fonts, wasm, locales and the worker), so a stale MW_WEB_DIR cannot skew it.
COPY apps/web/public/pdfjs /src/apps/web/public/pdfjs
COPY apps/web/public/pdf.worker.mjs /src/apps/web/public/pdf.worker.mjs
# The linked-mailbox scope is one list shared with the web client (t87).
COPY apps/web/src/api/linked-scope.json /src/apps/web/src/api/linked-scope.json
# JSON action socket routing/header/resource contract is shared with the client.
COPY apps/web/src/api/websocket-action-contract.json /src/apps/web/src/api/websocket-action-contract.json
COPY apps/web/src/api/native-read-intent-contract.json /src/apps/web/src/api/native-read-intent-contract.json
# File preview validation shares the client tool manifest.
COPY apps/web/src/viewers/previewTools.json /src/apps/web/src/viewers/previewTools.json

# ---------------------------------------------------------------------------
# Stage 2 — build: compile the Rust workspace independently of the web build.
# ---------------------------------------------------------------------------
# The image's rustc must match `rust-toolchain.toml` (rust-source brings that file
# in, and a mismatch makes rustup download the pinned toolchain inside the build).
# Bump both together.
FROM rust:1.98.1-bookworm@sha256:93ce27a88655056a51dbdd8f5f2d7ddc071c7b0070fb288a37b5a285fc83971e AS build
WORKDIR /src
# Keep optimized workspace intermediates in the existing persistent target cache.
# Explicit 16 units preserves the release profile's previous codegen partitioning.
ARG MW_CARGO_INCREMENTAL=0
ARG MW_BUILD_JOBS=8
ARG MW_BUILD_PROFILE=release
ARG MW_PRODUCT_SUPPORT_UNTIL=
ARG MW_BUILD_REVISION
ARG MW_BUILD_RELEASE_TAG
ARG TARGETPLATFORM
# Select the already-installed compiler explicitly. Otherwise rustup reads the
# checkout's developer component list and fetches clippy/rustfmt in this source-
# dependent build layer. check-image-pins.sh keeps this pin equal to the base.
ENV RUSTUP_TOOLCHAIN=1.98.1 \
    CARGO_INCREMENTAL=${MW_CARGO_INCREMENTAL} \
    CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16
COPY --from=rust-source /src/ /src/
COPY scripts/build/source_mirror.py /usr/local/lib/mailwoman-build/source_mirror.py
ENV MW_PRODUCT_SUPPORT_UNTIL=${MW_PRODUCT_SUPPORT_UNTIL} MW_BUILD_REVISION=${MW_BUILD_REVISION} MW_BUILD_RELEASE_TAG=${MW_BUILD_RELEASE_TAG}
# Immutable source is bound read-only; the versioned paired cache preserves
# unchanged source mtimes and Cargo state under one outer BuildKit lock.
# The first build in this new cache namespace is intentionally cold.
# Cache the cargo registry and target dir across builds; copy the finished
# binaries OUT of the (non-persisted) cache mount so later stages can COPY them.
RUN --mount=type=bind,from=rust-source,source=/src,target=/mw-input,ro \
    --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    --mount=type=cache,id=mailwoman-source-target-gnu-v1-${TARGETPLATFORM},target=/mw-build-cache,sharing=locked \
    printf '%s' "$MW_BUILD_REVISION" | grep -Eq '^[0-9a-f]{40}$' \
    && python3 --version \
    && mirror_cargo() { python3 /usr/local/lib/mailwoman-build/source_mirror.py --input /mw-input --cache-root /mw-build-cache -- "$@"; } \
    && export CARGO_BUILD_JOBS="${MW_BUILD_JOBS:-8}" \
    && case "$MW_BUILD_PROFILE" in \
         release) set -- ;; \
         fast) set -- --config 'profile.release.package.mw-server-core.opt-level=2' --config 'profile.release.package.mw-server.opt-level=2' ;; \
         *) echo 'MW_BUILD_PROFILE must be release or fast' >&2; exit 2 ;; \
       esac \
    && mirror_cargo cargo build --locked --release "$@" --bin mailwoman --bin mw-render --bin mw-mock-jmap \
    && mkdir -p /out /data-empty \
    && cp /mw-build-cache/target/release/mailwoman /mw-build-cache/target/release/mw-render /mw-build-cache/target/release/mw-mock-jmap /out/

# ---------------------------------------------------------------------------
# A restrictive checkout umask can leave these root-owned files at 0600.
# COPY --chmod also changes the destination directory, which needs traversal.
RUN chmod 0555 /src/plugins/dist && chmod 0444 /src/plugins/dist/*.wasm

# Stage 3 — runtime: production server image. Non-root, no shell, no package
# manager. Ships only the server and its render worker.
# ---------------------------------------------------------------------------
FROM gcr.io/distroless/cc-debian12:nonroot@sha256:9dac0a79194e45a7da0158a9c6da57b217585af0786db3845d1f0ec1a0dd182f AS runtime
ARG MW_BUILD_REVISION
LABEL org.opencontainers.image.revision=${MW_BUILD_REVISION}
COPY --from=build /out/mailwoman   /usr/local/bin/mailwoman
COPY --from=build /out/mw-render   /usr/local/bin/mw-render
COPY --from=web-image /web/dist /usr/lib/mailwoman/web
# First-party bridge/plugin `.wasm` components (26.9, t9-e5): no longer embedded in
# the binary — shipped as external, read-only data files and digest-pinned by the
# server (`v7_mount::FIRST_PARTY_DIGESTS`), which loads them from MW_PLUGIN_DIR and
# fails closed on a missing/tampered component. Canonical shipped layout: plugins/dist.
COPY --from=build /src/plugins/dist /usr/lib/mailwoman/plugins
# Writable data dir owned by the distroless `nonroot` user (uid 65532). The dir
# is created empty in the build stage; --chown sets ownership on copy. A named
# volume mounted here inherits this ownership, so the server can create the DB.
COPY --from=build --chown=65532:65532 /data-empty /data
ENV MW_BIND=0.0.0.0:8080 \
    MW_DB_PATH=/data/mailwoman.db \
    MW_RENDER_BIN=/usr/local/bin/mw-render \
    MW_PLUGIN_DIR=/usr/lib/mailwoman/plugins \
    MW_WEB_DIR=/usr/lib/mailwoman/web
EXPOSE 8080
VOLUME ["/data"]
USER nonroot
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/usr/local/bin/mailwoman", "healthcheck"]
ENTRYPOINT ["/usr/local/bin/mailwoman"]
CMD ["serve"]

# Opt-in glibc image for Linux system GSSAPI. The normal scratch and distroless
# images carry no system authentication libraries.
FROM debian:bookworm-slim@sha256:8fc23199a66929a35c183c2592c022cd5a99f07fd512fc0e1b9cee4b7329fe2c AS runtime-gssapi
ARG MW_BUILD_REVISION
LABEL org.opencontainers.image.revision=${MW_BUILD_REVISION}
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libgssapi-krb5-2 gss-ntlmssp \
    && rm -rf /var/lib/apt/lists/*
COPY --from=runtime /usr/local/bin/mailwoman /usr/local/bin/mailwoman
COPY --from=runtime /usr/local/bin/mw-render /usr/local/bin/mw-render
COPY --from=runtime /usr/lib/mailwoman /usr/lib/mailwoman
COPY --from=runtime --chown=65532:65532 /data /data
ENV MW_BIND=0.0.0.0:8080 \
    MW_DB_PATH=/data/mailwoman.db \
    MW_RENDER_BIN=/usr/local/bin/mw-render \
    MW_PLUGIN_DIR=/usr/lib/mailwoman/plugins \
    MW_WEB_DIR=/usr/lib/mailwoman/web \
    LM_COMPAT_LEVEL=3
EXPOSE 8080
VOLUME ["/data"]
USER 65532:65532
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/usr/local/bin/mailwoman", "healthcheck"]
ENTRYPOINT ["/usr/local/bin/mailwoman"]
CMD ["serve"]

# ---------------------------------------------------------------------------
# Stage 4 — mock: in-repo JMAP mock for deterministic E2E. Bundles `mailwoman`
# solely so the compose healthcheck can probe the mock's /healthz without a
# shell or curl in the distroless image.
# ---------------------------------------------------------------------------
FROM gcr.io/distroless/cc-debian12:nonroot@sha256:9dac0a79194e45a7da0158a9c6da57b217585af0786db3845d1f0ec1a0dd182f AS mock
ARG MW_BUILD_REVISION
LABEL org.opencontainers.image.revision=${MW_BUILD_REVISION}
COPY --from=build /out/mw-mock-jmap /usr/local/bin/mw-mock-jmap
COPY --from=build /out/mailwoman    /usr/local/bin/mailwoman
ENV MW_MOCK_PORT=8181
EXPOSE 8181
USER nonroot
HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=5 \
    CMD ["/usr/local/bin/mailwoman", "healthcheck", "--url", "http://127.0.0.1:8181/healthz"]
ENTRYPOINT ["/usr/local/bin/mw-mock-jmap"]

# ---------------------------------------------------------------------------
# Stage 5 — build-musl: statically link the server + render worker against musl
# libc, so the runtime image can be `FROM scratch` (no libc, no shell, no
# package manager). TLS uses rustls and statically linked AWS-LC, so the
# resulting image needs no runtime system TLS libraries.
#
# The Alpine rust image targets musl natively; RUSTFLAGS static-links the
# crt so the binaries have zero shared-object dependencies.
# ---------------------------------------------------------------------------
# Same pin as the `build` stage above — keep it equal to `rust-toolchain.toml`.
FROM rust:1.98.1-alpine@sha256:7cc1c22d77d9432f7fe012a70e6d3e555af54c2a6832700ed7d553f1769ae89f AS build-musl
# build-base = gcc + make + musl-dev, needed to compile the C/asm in `ring` and
# `zstd-sys` against musl for a fully static link. ca-certificates provides the
# root bundle copied into the scratch image for rustls upstream TLS.
RUN apk add --no-cache build-base ca-certificates python3
WORKDIR /src
ARG MW_CARGO_INCREMENTAL=0
ARG MW_BUILD_JOBS=8
ARG MW_BUILD_PROFILE=release
ARG MW_PRODUCT_SUPPORT_UNTIL=
ARG MW_BUILD_REVISION
ARG MW_BUILD_RELEASE_TAG
ENV RUSTFLAGS="-C target-feature=+crt-static" \
    RUSTUP_TOOLCHAIN=1.98.1 \
    CARGO_INCREMENTAL=${MW_CARGO_INCREMENTAL} \
    CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16
COPY --from=rust-source /src/ /src/
COPY scripts/build/source_mirror.py /usr/local/lib/mailwoman-build/source_mirror.py
ENV MW_PRODUCT_SUPPORT_UNTIL=${MW_PRODUCT_SUPPORT_UNTIL} MW_BUILD_REVISION=${MW_BUILD_REVISION} MW_BUILD_RELEASE_TAG=${MW_BUILD_RELEASE_TAG}
# Build a nonroot passwd/group and an empty data dir to carry into scratch.
RUN printf 'nonroot:x:65532:65532:nonroot:/data:/sbin/nologin\n' > /etc/mw-passwd \
    && printf 'nonroot:x:65532:\n' > /etc/mw-group \
    && mkdir -p /data-empty /tmp-empty
RUN --mount=type=bind,from=rust-source,source=/src,target=/mw-input,ro \
    --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    --mount=type=cache,id=mailwoman-source-target-musl-v1,target=/mw-build-cache,sharing=locked \
    printf '%s' "$MW_BUILD_REVISION" | grep -Eq '^[0-9a-f]{40}$' \
    && python3 --version \
    && mirror_cargo() { python3 /usr/local/lib/mailwoman-build/source_mirror.py --input /mw-input --cache-root /mw-build-cache -- "$@"; } \
    && export CARGO_BUILD_JOBS="${MW_BUILD_JOBS:-8}" \
    && case "$MW_BUILD_PROFILE" in \
         release) set -- ;; \
         fast) set -- --config 'profile.release.package.mw-server-core.opt-level=2' --config 'profile.release.package.mw-server.opt-level=2' ;; \
         *) echo 'MW_BUILD_PROFILE must be release or fast' >&2; exit 2 ;; \
       esac \
    && mirror_cargo cargo build --locked --release "$@" --timings --target x86_64-unknown-linux-musl \
        --bin mailwoman --bin mw-render \
    && mkdir -p /out-musl \
    && cp /mw-build-cache/target/x86_64-unknown-linux-musl/release/mailwoman \
          /mw-build-cache/target/x86_64-unknown-linux-musl/release/mw-render /out-musl/ \
    && cp /mw-build-cache/target/cargo-timings/cargo-timing.html /out-musl/cargo-timing.html

# Export the default deployment compiler's per-crate timeline without copying
# the source tree, compiler caches or application data into the report directory.
# docker buildx build --target build-timings --output type=local,dest=.orchestration/build-timings .
RUN chmod 0555 /src/plugins/dist && chmod 0444 /src/plugins/dist/*.wasm

FROM scratch AS build-timings
COPY --from=build-musl /out-musl/cargo-timing.html /cargo-timing.html

# ---------------------------------------------------------------------------
# Stage 6 — runtime-static: FROM scratch. The hardened production image (X3).
# Ships only the two static binaries, the CA bundle (for rustls upstream TLS),
# a single nonroot passwd/group entry, and the read-only first-party plugins.
# No libc, no shell, no coreutils — the attack surface is the binary alone.
#
# Build/select explicitly:  docker build --target runtime-static -t mailwoman:static .
# This final stage is also Docker's default when no target is specified.
# ---------------------------------------------------------------------------
FROM scratch AS runtime-static
ARG MW_BUILD_REVISION
LABEL org.opencontainers.image.revision=${MW_BUILD_REVISION}
COPY --from=build-musl /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=build-musl /etc/mw-passwd /etc/passwd
COPY --from=build-musl /etc/mw-group  /etc/group
COPY --from=build-musl /out-musl/mailwoman /usr/local/bin/mailwoman
COPY --from=build-musl /out-musl/mw-render /usr/local/bin/mw-render
COPY --from=web-static /web/dist /usr/lib/mailwoman/web
# Plugins are committed, read-only data files — take them from the musl build
# context so the scratch image never depends on the glibc `build` stage.
COPY --from=build-musl /src/plugins/dist /usr/lib/mailwoman/plugins
# Writable data dir + /tmp, owned by the nonroot uid. A named volume mounted at
# /data inherits this ownership so the server can create its DB.
COPY --from=build-musl --chown=65532:65532 /data-empty /data
COPY --from=build-musl --chown=65532:65532 /tmp-empty  /tmp
ENV MW_BIND=0.0.0.0:8080 \
    MW_DB_PATH=/data/mailwoman.db \
    MW_RENDER_BIN=/usr/local/bin/mw-render \
    MW_PLUGIN_DIR=/usr/lib/mailwoman/plugins \
    MW_WEB_DIR=/usr/lib/mailwoman/web \
    SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt
EXPOSE 8080
VOLUME ["/data"]
USER 65532:65532
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/usr/local/bin/mailwoman", "healthcheck"]
ENTRYPOINT ["/usr/local/bin/mailwoman"]
CMD ["serve"]
