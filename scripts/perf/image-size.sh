#!/usr/bin/env sh
# Container-image size gate (SPEC §23). Gates the image that deploys:
# Dockerfile target `runtime-static` (FROM scratch + musl-static), the target
# deploy.sh builds and supply-chain.yml publishes (docs/deploy/packaging.md).
# The distroless `runtime` target is built and its size reported, not gated
# (PERF_IMAGE_REPORT_RUNTIME=0 skips that second build).
#
# MEASURED, not asserted: builds the Dockerfile target and reads the REAL image
# size (the larger of `docker image inspect .Size` and the `docker history` layer
# sum), prints it, and FAILS on over-budget. Needs Docker (a Linux CI runner).
#
# 2026-12-08 / t141 REVISED: 290 MB = ceil(263.4 MB x 1.10). The user decided on
# 2026-12-08 that artifact size gates (server binary, images, desktop shells)
# follow the measured size plus about 10% and that builds stay fast: no fat LTO,
# no codegen-units=1, only cuts that cost no build time and change no behaviour
# ("size budget is not an issue honestly id prefer faster builds"). Basis:
# runtime-static at 3d0f76df1 (published ghcr image, file bytes 300.94 MB decimal
# = 287.0 MB) minus the t141 web-image cuts (hidden source maps stored as
# .map.br, raw PDF viewer files left out: 100.10 -> 75.33 MB decimal), = 263.4 MB.
# Earlier history (205 MB = 178 x 1.15 on `runtime`, 26.9):
# docs/perf/size-budget-revision.md.
#
# Budget override: PERF_IMAGE_BUDGET_MB (default 290).
# Reuse already-built images (skip docker build): PERF_SKIP_BUILD=1 with
# PERF_IMAGE_TAG (gated, runtime-static) and PERF_IMAGE_RUNTIME_TAG (reported).
#
# Usage: scripts/perf/image-size.sh
set -eu

BUDGET_MB="${PERF_IMAGE_BUDGET_MB:-290}"
BUDGET_BYTES=$((BUDGET_MB * 1024 * 1024))
TAG="${PERF_IMAGE_TAG:-mailwoman-perf:runtime-static}"
RUNTIME_TAG="${PERF_IMAGE_RUNTIME_TAG:-mailwoman-perf:runtime}"
REPORT_RUNTIME="${PERF_IMAGE_REPORT_RUNTIME:-1}"

build() { # <target> <tag>
  if [ "${PERF_SKIP_BUILD:-0}" != "1" ]; then
    echo "[image-size] building $1 image ($2) from the existing Dockerfile..."
    source_revision=${MW_BUILD_REVISION:-$(git rev-parse HEAD)}
    DOCKER_BUILDKIT=1 docker build --build-arg "MW_BUILD_REVISION=$source_revision" --target "$1" -t "$2" .
  fi
}

# Bytes of an image: `docker image inspect .Size` (uncompressed on-disk bytes on
# Linux CI runners), cross-checked against the `docker history` layer sum, since
# some Docker Desktop builds under-report .Size (containerd store: compressed).
# The larger of the two counts, so a bogus small number never passes.
image_bytes() { # <tag>
  inspect="$(docker image inspect "$1" --format '{{.Size}}' 2>/dev/null || echo 0)"
  history="$(docker history "$1" --no-trunc --format '{{.Size}}' 2>/dev/null     | awk '
      /[0-9]/ {
        v=$0; sub(/[A-Za-z]+$/,"",v); u=$0; sub(/^[0-9.]+/,"",u);
        m=1; if(u=="kB")m=1000; else if(u=="MB")m=1000000; else if(u=="GB")m=1000000000;
        total += v*m;
      }
      END { printf "%d", total }')"
  bytes="$inspect"
  if [ "${history:-0}" -gt "${bytes:-0}" ] 2>/dev/null; then bytes="$history"; fi
  echo "[image-size]   $1: inspect .Size=$(awk "BEGIN{printf \"%.1f\", ${inspect:-0}/1048576}")MB, history-sum=$(awk "BEGIN{printf \"%.1f\", ${history:-0}/1048576}")MB (the larger counts)" >&2
  echo "${bytes:-0}"
}

mb() { awk "BEGIN{printf \"%.2f\", $1/1048576}"; }

build runtime-static "$TAG"
BYTES="$(image_bytes "$TAG")"
if [ -z "$BYTES" ] || [ "$BYTES" -eq 0 ] 2>/dev/null; then
  echo "[image-size] FAIL: could not read image size for $TAG" >&2
  exit 1
fi
echo "[image-size] $TAG (runtime-static, gated) = $(mb "$BYTES") MB (${BYTES} B) — budget ${BUDGET_MB} MB"

if [ "$REPORT_RUNTIME" != "0" ]; then
  build runtime "$RUNTIME_TAG"
  RUNTIME_BYTES="$(image_bytes "$RUNTIME_TAG")"
  echo "[image-size] $RUNTIME_TAG (runtime, distroless, reported only) = $(mb "$RUNTIME_BYTES") MB (${RUNTIME_BYTES} B)"
fi

if [ "$BYTES" -gt "$BUDGET_BYTES" ]; then
  echo "[image-size] FAIL: the runtime-static image exceeds ${BUDGET_MB} MB (SPEC §23)." >&2
  exit 1
fi
echo "[image-size] OK: runtime-static image < ${BUDGET_MB} MB (SPEC §23)"
