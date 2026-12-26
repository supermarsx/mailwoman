#!/usr/bin/env bash
# Local parser/Git/Docker-stub fixtures. No registry, build, container or data access.
set -Eeuo pipefail
ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
fail(){ printf 'FAIL: %s\n' "$*" >&2; exit 1; }
mkdir -p "$work/parser/scripts"
cp "$ROOT/scripts/deploy-stack.sh" "$work/parser/scripts/"
awk '{print} $0=="update_checkout" {print "printf '\''prebuilt=%s pull=%s\\n'\'' \"$PREBUILT\" \"$PULL\"; exit 0"}' "$ROOT/deploy.sh" > "$work/parser/deploy.sh"
reject(){ if bash "$work/parser/deploy.sh" "$@" > "$work/reject.log" 2>&1; then fail "conflicting prebuilt options accepted: $*"; fi; }
reject deploy --no-pull --prebuilt --image example:test
reject deploy --no-pull --prebuilt --image-tag test
reject deploy --no-pull --prebuilt --no-build
reject deploy --no-pull --prebuilt --build-profile fast
reject deploy --prebuilt --pull-only
reject maintenance --no-pull --prebuilt
reject init --no-pull --prebuilt
reject deploy --no-pull --wait-for-build
reject deploy --no-pull --prebuilt --build-wait-timeout 60
reject deploy --no-pull --prebuilt --wait-for-build --build-wait-timeout
for seconds in 0 -1 nan 86401 999999999999999999999999; do
    reject deploy --no-pull --prebuilt --wait-for-build --build-wait-timeout "$seconds"
done
bash "$work/parser/deploy.sh" deploy --no-pull --prebuilt --pull --require-signature > "$work/parse.log" 2>&1
grep -qx 'prebuilt=true pull=true' "$work/parse.log" || fail 'prebuilt pull/signature parsing failed'
bash "$work/parser/deploy.sh" deploy --no-pull > "$work/default.log" 2>&1
grep -qx 'prebuilt=false pull=false' "$work/default.log" || fail 'local build default changed'
mkdir -p "$work/dry/scripts"
cp "$ROOT/deploy.sh" "$work/dry/deploy.sh"
cp "$ROOT/scripts/deploy-stack.sh" "$work/dry/scripts/"
bash "$work/dry/deploy.sh" deploy --prebuilt --dry-run --no-pull > "$work/dry.log" 2>&1
grep -q 'ghcr.io/supermarsx/mailwoman:master' "$work/dry.log" || fail 'dry run omitted published image reference'
grep -q 'No local compilation' "$work/dry.log" || fail 'dry run omitted prebuilt behavior'
[[ ! -d $work/dry/.deploy.local ]] || fail 'dry run created deployment state'

# Source exact late resolution and existing signature/pull/image-ID branches.
awk '/^if \$PREBUILT; then$/ {n++;if(n==2)copy=1} copy{print} copy && /^fi$/ {exit}' "$ROOT/deploy.sh" > "$work/select.sh"
awk '/^image_repository\(\)/ {copy=1} /^check_signature\(\)/ {copy=0} copy{print}' "$ROOT/deploy.sh" > "$work/repository.sh"
awk '/^image_digest\(\)/ {copy=1} /^load_active\(\)/ {copy=0} copy{print}' "$ROOT/deploy.sh" > "$work/digest.sh"
awk '/^        built=false$/ {copy=1} copy && /^        if \[\[ \$EXPOSURE == caddy/ {exit} copy{print}' "$ROOT/deploy.sh" > "$work/image.sh"
log(){ printf '%s\n' "$*" >> "$work/trace"; }
# The fragments below are cut from deploy.sh at test time, so there is no file to follow.
# shellcheck source=/dev/null
source "$work/repository.sh"
# shellcheck source=/dev/null
source "$work/digest.sh"
image_id=sha256:$(printf '1%.0s' {1..64})
digest=sha256:$(printf '2%.0s' {1..64})
docker(){
    { printf 'docker'; printf ' <%s>' "$@"; printf '\n'; } >> "$work/trace"
    case "$1 $2" in
        'pull '*) [[ ${REGISTRY_FAIL:-false} == false ]] || return 9 ;;
        'image inspect')
            if [[ $* == *RepoDigests* ]]; then
                [[ ${*: -1} == "$image_id" ]] || fail 'digest lookup used mutable tag instead of selected ID'
                printf '%s@%s\n' "$repository" "$digest"
            else printf '%s\n' "$image_id"; fi ;;
        *) fail "unexpected Docker operation $*" ;;
    esac
}
# Check the Docker stand-in before handing it to the dynamically sourced code.
# The failed-pull path below depends on it propagating the registry exit status.
REGISTRY_FAIL=true docker pull example:test && fail 'registry stub accepted a failed pull'
[[ $? == 9 ]] || fail 'registry stub did not preserve the registry failure status'
check_signature(){
    [[ $1 == true ]] || fail 'prebuilt did not select registry verification path'
    log "signature $IMAGE"
    if [[ ${SIGNED:-true} == true ]]; then IMAGE="$repository@$digest"; fi
}
build_local_image(){ fail 'prebuilt attempted source build'; }
# shellcheck disable=SC2034 # read by the deploy.sh fragments sourced in the loop
NO_BUILD=false PREBUILT=true PULL=true WAIT_FOR_BUILD=false
for repository in ghcr.io/supermarsx/mailwoman registry.example.test:5000/custom/mailwoman; do
    # shellcheck disable=SC2034 # IMAGE_REPOSITORY is read by select.sh
    if [[ $repository == ghcr.io/supermarsx/mailwoman ]]; then IMAGE_REPOSITORY=''; else IMAGE_REPOSITORY=$repository; fi
    IMAGE='' IMAGE_ID='' IMAGE_DIGEST='' SIGNED=true
    # shellcheck source=/dev/null
    source "$work/select.sh"
    [[ $IMAGE == "$repository:master" ]] || fail 'prebuilt reference/default/override differs'
    # shellcheck source=/dev/null
    source "$work/image.sh"
    # shellcheck disable=SC2154 # built is set by image.sh
    [[ $IMAGE == "$repository@$digest" && $IMAGE_ID == "$image_id" && $IMAGE_DIGEST == "$repository@$digest" && $built == false ]] || fail 'verified pulled image was not pinned'
    grep -qF "docker <pull> <$repository@$digest>" "$work/trace" || fail 'verified immutable reference not pulled'
done
# Registry failures must stop before image selection, with no fallback build.
export -f docker log check_signature build_local_image image_digest image_repository fail
export work image_id digest WAIT_FOR_BUILD
if REGISTRY_FAIL=true NO_BUILD=false PREBUILT=true PULL=true SIGNED=true bash -e -c '
    IMAGE= IMAGE_ID= IMAGE_DIGEST= IMAGE_REPOSITORY= repository=ghcr.io/supermarsx/mailwoman
    source "$work/select.sh"
    source "$work/image.sh"
    printf "UNEXPECTED CONTINUATION\n"
' > "$work/unavailable.log" 2>&1; then fail 'registry failure was ignored'; fi
! grep -q 'UNEXPECTED CONTINUATION' "$work/unavailable.log" || fail 'registry failure continued'

export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null GIT_TERMINAL_PROMPT=0
export GIT_AUTHOR_NAME=DeployTest GIT_AUTHOR_EMAIL=deploy@example.test
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL
unset MW_DEPLOY_GIT_SYNCED
git init -q --bare "$work/remote.git"
git init -q -b main "$work/author"
mkdir -p "$work/author/scripts"
cp "$work/parser/deploy.sh" "$work/author/deploy.sh"
cp "$ROOT/scripts/deploy-stack.sh" "$work/author/scripts/"
git -C "$work/author" add .
git -C "$work/author" commit -qm initial
git -C "$work/author" remote add origin "$work/remote.git"
git -C "$work/author" push -qu origin main
git --git-dir="$work/remote.git" symbolic-ref HEAD refs/heads/main
git clone -q "$work/remote.git" "$work/client"
printf '\n# changed script\n' >> "$work/author/deploy.sh"
git -C "$work/author" commit -qam updated
git -C "$work/author" push -q
bash "$work/client/deploy.sh" deploy --prebuilt > "$work/reexec.log" 2>&1
grep -qx 'prebuilt=true pull=true' "$work/reexec.log" || fail 'Git re-exec discarded prebuilt mode'
[[ $(git -C "$work/client" rev-parse HEAD) == "$(git -C "$work/author" rev-parse HEAD)" ]] || fail 'script update did not occur'
printf 'PASS: prebuilt CLI/re-exec, canonical/configured master tags, verified digest pull, immutable ID metadata, registry failure and no local build\n'

# The waiting cases execute the real CLI and local Git update. Stop at entry
# to the backup function, and refuse all container/build/volume write commands.
unset -f docker
mkdir -p "$work/wait-author/scripts" "$work/wait-bin"
cp "$ROOT/scripts/deploy-stack.sh" "$work/wait-author/scripts/"
awk '{print} $0=="snapshot() {" {
    print "    printf '\''backup <%s> <%s> <%s>\\n'\'' \"$IMAGE\" \"$IMAGE_ID\" \"$IMAGE_DIGEST\" >> \"$WAIT_TRACE\""
    print "    exit 0"
}' "$ROOT/deploy.sh" > "$work/wait-author/deploy.sh"
git init -q --bare "$work/wait-remote.git"
git init -q -b master "$work/wait-author"
git -C "$work/wait-author" add .
git -C "$work/wait-author" commit -qm waiting-base
git -C "$work/wait-author" remote add origin "$work/wait-remote.git"
git -C "$work/wait-author" push -qu origin master
git --git-dir="$work/wait-remote.git" symbolic-ref HEAD refs/heads/master
git clone -q "$work/wait-remote.git" "$work/wait-client"
printf '\n# changed wait fixture\n' >> "$work/wait-author/deploy.sh"
git -C "$work/wait-author" commit -qam waiting-update
git -C "$work/wait-author" push -q
WAIT_SHA=$(git -C "$work/wait-author" rev-parse HEAD)
WAIT_REPO=ghcr.io/supermarsx/mailwoman
WAIT_TAG="$WAIT_REPO:sha-${WAIT_SHA:0:7}"
WAIT_DIGEST="$WAIT_REPO@$digest"
WAIT_IMAGE_ID=$image_id
WAIT_TRACE=$work/wait.trace
WAIT_COUNT=$work/wait.count
WAIT_STATE=$work/wait-state
WAIT_ORIGINAL_PATH=$PATH
export WAIT_SHA WAIT_REPO WAIT_TAG WAIT_DIGEST WAIT_IMAGE_ID WAIT_TRACE WAIT_COUNT WAIT_STATE
cat > "$work/wait-bin/cosign" <<'STANDIN'
#!/usr/bin/env bash
set -euo pipefail
ref=${*: -1}
printf 'cosign <%s>\n' "$ref" >> "$WAIT_TRACE"
[[ $# == 6 && $1 == verify && $2 == --certificate-identity && $3 == https://github.com/supermarsx/mailwoman/.github/workflows/supply-chain.yml@refs/heads/master && $4 == --certificate-oidc-issuer && $5 == https://token.actions.githubusercontent.com ]] || exit 17
if [[ $ref == "$WAIT_TAG" ]]; then
    [[ ! -e $WAIT_STATE/.lock ]] || { printf 'wait held installation lock\n' >> "$WAIT_TRACE"; exit 18; }
    if [[ ${WAIT_EXPECT_ABSENT:-false} == true && -e $WAIT_STATE ]]; then
        printf 'wait created installation state\n' >> "$WAIT_TRACE"; exit 19
    fi
    attempts=0
    [[ ! -e $WAIT_COUNT ]] || read -r attempts < "$WAIT_COUNT"
    printf '%s\n' "$((attempts+1))" > "$WAIT_COUNT"
    case "$WAIT_SCENARIO" in
        delayed) ((attempts > 0)) || exit 20 ;;
        absent) exit 20 ;;
        hung) sleep 30; exit 20 ;;
        ambiguous)
            printf '[{"critical":{"image":{"docker-manifest-digest":"%s"}}},{"critical":{"image":{"docker-manifest-digest":"sha256:%s"}}}]\n' "${WAIT_DIGEST##*@}" "$(printf '3%.0s' {1..64})"
            exit 0 ;;
    esac
elif [[ $ref != "$WAIT_DIGEST" ]]; then
    printf 'unexpected verification reference\n' >> "$WAIT_TRACE"; exit 21
fi
printf '[{"critical":{"image":{"docker-manifest-digest":"%s"}}}]\n' "${WAIT_DIGEST##*@}"
STANDIN
cat > "$work/wait-bin/docker" <<'STANDIN'
#!/usr/bin/env bash
set -euo pipefail
{ printf 'docker'; printf ' <%s>' "$@"; printf '\n'; } >> "$WAIT_TRACE"
case "$1 $2" in
    'info --format')
        case "$3" in
            '{{.OSType}}') printf 'linux\n' ;;
            '{{.NCPU}}') printf '8\n' ;;
            *) exit 23 ;;
        esac ;;
    'compose version') printf '2.30.0\n' ;;
    'compose --project-name')
        [[ " $* " == *' config --quiet '* || " $* " == *' ps -q '* ]] || exit 24 ;;
    'pull '*)
        [[ $2 == "$WAIT_DIGEST" ]] || exit 25 ;;
    'image inspect')
        candidate=${*: -1}
        case "$*" in
            *org.opencontainers.image.revision*)
                [[ $candidate == "$WAIT_IMAGE_ID" || $candidate == "$WAIT_DIGEST" ]] || exit 26
                if [[ $WAIT_SCENARIO == mismatch ]]; then
                    suffix=0
                    [[ ${WAIT_SHA: -1} != 0 ]] || suffix=1
                    printf '%s%s\n' "${WAIT_SHA:0:39}" "$suffix"
                else printf '%s\n' "$WAIT_SHA"; fi ;;
            *RepoDigests*)
                [[ $candidate == "$WAIT_IMAGE_ID" ]] || exit 27
                printf '%s\n' "$WAIT_DIGEST" ;;
            *'{{.Id}}'*)
                [[ $candidate == "$WAIT_DIGEST" ]] || exit 28
                printf '%s\n' "$WAIT_IMAGE_ID" ;;
            *) exit 29 ;;
        esac ;;
    *) exit 30 ;;
esac
STANDIN
chmod +x "$work/wait-bin/cosign" "$work/wait-bin/docker"
sleep() {
    if [[ ${WAIT_SCENARIO:-} == delayed ]]; then return 0; fi
    command sleep "$@"
}
export -f sleep

run_wait() {
    local scenario=$1; shift
    : > "$WAIT_TRACE"
    rm -f -- "$WAIT_COUNT"
    PATH="$work/wait-bin:$WAIT_ORIGINAL_PATH" DOCKER_HOST=unix:///fixture/docker.sock WAIT_SCENARIO="$scenario" \
        timeout --kill-after=1s 20s bash "$work/wait-client/deploy.sh" deploy --state-dir "$WAIT_STATE" --prebuilt --wait-for-build "$@" > "$work/wait.log" 2>&1
}

# Make an existing installation with the real local init path. No Docker is
# called by init and no files belong to a real installation.
bash "$work/wait-client/deploy.sh" init --state-dir "$WAIT_STATE" --no-pull --port 18190 > "$work/wait-init.log" 2>&1
mkdir -p "$WAIT_STATE/active"
cp "$WAIT_STATE/deploy.env" "$WAIT_STATE/app.env" "$WAIT_STATE/active/"
printf 'IMAGE_ID=%s\nDATA_VOLUME=wait_fixture_data\n' "$WAIT_IMAGE_ID" > "$WAIT_STATE/active/release.env"
run_wait delayed --build-wait-timeout 15 || { cat "$work/wait.log" >&2; fail 'wait did not deploy after the expected signature arrived'; }
[[ $(git -C "$work/wait-client" rev-parse HEAD) == "$WAIT_SHA" ]] || fail 'wait selected the source before the update'
[[ $(grep -cFx "cosign <$WAIT_TAG>" "$WAIT_TRACE") == 2 ]] || fail 'wait did not retry the same commit tag'
grep -Fx "cosign <$WAIT_DIGEST>" "$WAIT_TRACE" >/dev/null || fail 'deploy did not reverify the selected digest'
grep -Fx "docker <pull> <$WAIT_DIGEST>" "$WAIT_TRACE" >/dev/null || fail 'deploy did not pull the verified digest'
grep -Fx "backup <$WAIT_DIGEST> <$WAIT_IMAGE_ID> <$WAIT_DIGEST>" "$WAIT_TRACE" >/dev/null || fail 'backup began without a verified immutable image'
awk '/^cosign .*:sha-/ { attempts++; if (docker_seen) exit 1 } /^docker / { docker_seen=1 } END { if (attempts != 2) exit 1 }' "$WAIT_TRACE" ||
    fail 'Docker was used before the missing signature caught up'
awk -v ref="<$WAIT_DIGEST>" '
    $0 == "cosign " ref { verified = NR }
    $0 == "docker <pull> " ref { pulled = NR }
    /^docker .*org.opencontainers.image.revision/ { revision = NR }
    /^backup / { backup = NR }
    END { if (!(verified && verified < pulled && pulled < revision && revision < backup)) exit 1 }
' "$WAIT_TRACE" || fail 'digest verification and OCI revision check did not precede backup'
! grep -q '^wait ' "$WAIT_TRACE" || fail 'waiting took the installation lock or created state'

if run_wait mismatch --no-pull --build-wait-timeout 5; then fail 'accepted a different full OCI revision with the same short SHA'; fi
grep -Fq 'Signed image revision does not match' "$work/wait.log" || fail 'OCI label mismatch did not explain refusal'
! grep -q '^backup ' "$WAIT_TRACE" || fail 'the wrong revision reached backup'

# No signature, or a single hung probe, must leave even a new install alone.
WAIT_STATE=$work/wait-missing
export WAIT_EXPECT_ABSENT=true
for scenario in absent hung; do
    status=0
    run_wait "$scenario" --no-pull --build-wait-timeout 1 || status=$?
    [[ $status != 0 && $status != 124 && $status != 137 ]] || fail "$scenario wait succeeded or exceeded the external test deadline"
    grep -Fx "cosign <$WAIT_TAG>" "$WAIT_TRACE" >/dev/null || fail "$scenario never checked the selected commit"
    grep -Fq 'Timed out after 1s waiting for a signed image' "$work/wait.log" || fail "$scenario did not report the deploy wait deadline"
    ! grep -Eq '^(wait |docker |backup )' "$WAIT_TRACE" || fail "$scenario mutated the deployment during its wait"
    [[ ! -e $WAIT_STATE ]] || fail "$scenario created deployment state"
done
if run_wait ambiguous --no-pull --build-wait-timeout 5; then fail 'accepted a verification response with two manifests'; fi
grep -Fq 'without returning one unambiguous digest' "$work/wait.log" || fail 'ambiguous digest did not explain refusal'
! grep -Eq '^(wait |docker |backup )' "$WAIT_TRACE" || fail 'ambiguous signature reached deployment'
[[ ! -e $WAIT_STATE ]] || fail 'ambiguous signature created deployment state'
run_wait absent --dry-run --no-pull --build-wait-timeout 60
grep -F "$WAIT_TAG" "$work/wait.log" >/dev/null || fail 'dry run omitted the selected commit tag'
[[ ! -s $WAIT_TRACE && ! -e $WAIT_STATE ]] || fail 'dry run contacted the registry/Docker or created state'
printf 'PASS: wait pins updated Git SHA, retries signatures, verifies an immutable image and full OCI revision before backup, and times out without touching the installation\n'
